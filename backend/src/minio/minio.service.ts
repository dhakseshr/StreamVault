import { Injectable, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as Minio from 'minio';

@Injectable()
export class MinioService implements OnModuleInit {
  private client: Minio.Client;

  constructor(private config: ConfigService) {
    this.client = new Minio.Client({
      endPoint: config.get('MINIO_ENDPOINT') || 'localhost',
      port: parseInt(config.get('MINIO_PORT') || '9000'),
      useSSL: false,
      accessKey: config.get('MINIO_ACCESS_KEY') || 'minioadmin',
      secretKey: config.get('MINIO_SECRET_KEY') || 'minioadmin',
    });
  }

  async onModuleInit() {
    const buckets = ['raw-videos', 'processed-videos', 'thumbnails'];
    for (const bucket of buckets) {
      const exists = await this.client.bucketExists(bucket);
      if (!exists) await this.client.makeBucket(bucket);
    }
  }

  async putObject(bucket: string, name: string, data: Buffer | NodeJS.ReadableStream, size?: number) {
    return this.client.putObject(bucket, name, data, size);
  }

  async getObject(bucket: string, name: string): Promise<NodeJS.ReadableStream> {
    return this.client.getObject(bucket, name);
  }

  async removeObject(bucket: string, name: string) {
    return this.client.removeObject(bucket, name);
  }

  async presignedPutUrl(bucket: string, name: string, expiry = 3600): Promise<string> {
    return this.client.presignedPutObject(bucket, name, expiry);
  }

  async presignedGetUrl(bucket: string, name: string, expiry = 3600): Promise<string> {
    return this.client.presignedGetObject(bucket, name, expiry);
  }

  async listObjects(bucket: string, prefix: string): Promise<string[]> {
    return new Promise((resolve, reject) => {
      const keys: string[] = [];
      const stream = this.client.listObjects(bucket, prefix, true);
      stream.on('data', (obj) => keys.push(obj.name));
      stream.on('end', () => resolve(keys));
      stream.on('error', reject);
    });
  }
}
