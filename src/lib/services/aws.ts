// AWS 클라이언트 초기화

import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';
import { S3Client } from '@aws-sdk/client-s3';

const region = process.env.AWS_REGION || 'ap-northeast-2';

const credentials = {
  accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
};

export const dynamoClient = DynamoDBDocumentClient.from(
  new DynamoDBClient({ region, credentials })
);

export const s3Client = new S3Client({ region, credentials });

export const S3_BUCKET = process.env.S3_BUCKET_NAME || 'wooriharu-storage-2026';