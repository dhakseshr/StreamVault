Name: R Dhaksesh

# StreamVault

Cloud-native distributed video streaming and transcoding platform.

## Stack

- **Frontend**: Next.js 15, TypeScript, Tailwind CSS, ShadCN UI, TanStack Query, Zustand
- **Backend**: NestJS, TypeScript, Prisma ORM
- **Database**: PostgreSQL 16
- **Cache/Queue**: Redis + BullMQ
- **Storage**: MinIO (S3-compatible)
- **Media**: FFmpeg transcoding workers
- **Auth**: JWT + Refresh Token Rotation + RBAC

## Quick Start

```bash
docker-compose up
```

- Frontend: http://localhost:3000
- Backend API: http://localhost:4000
- MinIO Console: http://localhost:9001
- API Docs: http://localhost:4000/api

## Features

- Chunked video upload (up to 5GB) with resume support
- Multi-resolution transcoding: 240p, 480p, 720p, 1080p
- HLS adaptive bitrate streaming
- Custom video player with quality selection
- Full-text search with PostgreSQL tsvector
- Recommendation engine with watch history
- Creator dashboard with analytics
- Admin dashboard with moderation tools
- Role-based access control (User, Creator, Admin)
