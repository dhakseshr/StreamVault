import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Queue, Worker, Job } from 'bullmq';

@Injectable()
export class BullService {
  private queues = new Map<string, Queue>();

  private connection: { host: string; port: number };

  constructor(private config: ConfigService) {
    const url = config.get('REDIS_URL') || 'redis://localhost:6379';
    const parsed = new URL(url);
    this.connection = { host: parsed.hostname, port: parseInt(parsed.port || '6379') };
  }

  getQueue(name: string): Queue {
    if (!this.queues.has(name)) {
      this.queues.set(name, new Queue(name, { connection: this.connection }));
    }
    return this.queues.get(name);
  }

  addJob(queue: string, name: string, data: any, opts?: any) {
    return this.getQueue(queue).add(name, data, opts);
  }

  createWorker(queue: string, processor: (job: Job) => Promise<any>): Worker {
    return new Worker(queue, processor, { connection: this.connection });
  }
}
