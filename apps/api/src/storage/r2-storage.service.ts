import {
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

@Injectable()
export class R2StorageService {
  private readonly client: S3Client | null;
  private readonly bucket: string | null;
  private readonly localDir = path.resolve(process.cwd(), '.local-exports');

  constructor() {
    const endpoint = process.env.R2_ENDPOINT;
    const accessKeyId = process.env.R2_ACCESS_KEY_ID;
    const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
    const bucket = process.env.R2_BUCKET_NAME;

    if (endpoint && accessKeyId && secretAccessKey && bucket) {
      this.client = new S3Client({
        region: process.env.R2_REGION ?? process.env.STORAGE_REGION ?? 'auto',
        endpoint,
        requestChecksumCalculation: 'WHEN_REQUIRED',
        responseChecksumValidation: 'WHEN_REQUIRED',
        credentials: {
          accessKeyId,
          secretAccessKey,
        },
      });
      this.bucket = bucket;
    } else {
      this.client = null;
      this.bucket = null;
    }
  }

  isConfigured(): boolean {
    return Boolean(this.client && this.bucket);
  }

  private isLocalDevFallbackAllowed(): boolean {
    return process.env.NODE_ENV !== 'production';
  }

  private assertConfigured(): { client: S3Client; bucket: string } {
    if (!this.client || !this.bucket) {
      throw new ServiceUnavailableException({
        code: 'STORAGE_NOT_CONFIGURED',
        message:
          'Cloudflare R2 storage is not configured. Set R2_ENDPOINT, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, and R2_BUCKET_NAME in .env.',
      });
    }
    return { client: this.client, bucket: this.bucket };
  }

  private resolveLocalPath(key: string): string {
    const normalized = path.normalize(key).replace(/^(\.\.(\/|\\|$))+/, '');
    return path.join(this.localDir, normalized);
  }

  async uploadPdf(key: string, body: Buffer): Promise<string> {
    if (!this.isConfigured() && this.isLocalDevFallbackAllowed()) {
      const target = this.resolveLocalPath(key);
      await mkdir(path.dirname(target), { recursive: true });
      await writeFile(target, body);
      return key;
    }

    const { client, bucket } = this.assertConfigured();
    const putCommand = new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      ContentType: 'application/pdf',
    });
    const uploadUrl = await getSignedUrl(client, putCommand, { expiresIn: 300 });
    const res = await fetch(uploadUrl, {
      method: 'PUT',
      body: new Uint8Array(body),
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Length': String(body.byteLength),
      },
    });
    if (!res.ok) {
      throw new ServiceUnavailableException({
        code: 'STORAGE_UPLOAD_FAILED',
        message: `Object storage upload failed with status ${res.status}.`,
      });
    }
    return key;
  }

  async getSignedDownloadUrl(
    key: string,
    exportId: string,
    expiresInSeconds = 900,
  ): Promise<string> {
    if (!this.isConfigured() && this.isLocalDevFallbackAllowed()) {
      const baseUrl = process.env.BETTER_AUTH_URL ?? 'http://localhost:4000';
      return `${baseUrl}/api/v1/exports/${exportId}/file`;
    }

    const { client, bucket } = this.assertConfigured();
    const command = new GetObjectCommand({
      Bucket: bucket,
      Key: key,
    });
    return getSignedUrl(client, command, { expiresIn: expiresInSeconds });
  }

  async readLocalFile(key: string): Promise<Buffer> {
    const target = this.resolveLocalPath(key);
    return readFile(target);
  }
}
