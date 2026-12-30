// Creates the quotes table in DynamoDB Local, with the same settings as infra/template.yaml.
import { setTimeout as wait } from 'node:timers/promises';
import {
  CreateTableCommand,
  DynamoDBClient,
  ResourceInUseException,
  UpdateTimeToLiveCommand,
} from '@aws-sdk/client-dynamodb';

const MAX_ATTEMPTS = 10;

const endpoint = process.env.DYNAMODB_ENDPOINT;
const tableName = process.env.TABLE_NAME;
// Without an endpoint the SDK would use a real AWS account.
if (!endpoint) throw new Error('DYNAMODB_ENDPOINT is not set. This script is for local use only.');

const client = new DynamoDBClient({
  endpoint,
  // The same fake key as in api/src/quotes.ts, because DynamoDB Local keeps separate tables per key.
  credentials: { accessKeyId: 'fake', secretAccessKey: 'fake' },
});

/** Creates the table, or returns false if it already exists. */
async function createTable(): Promise<boolean> {
  try {
    await client.send(
      new CreateTableCommand({
        TableName: tableName,
        AttributeDefinitions: [{ AttributeName: 'pk', AttributeType: 'S' }],
        KeySchema: [{ AttributeName: 'pk', KeyType: 'HASH' }],
        ProvisionedThroughput: { ReadCapacityUnits: 10, WriteCapacityUnits: 10 },
      }),
    );
    return true;
  } catch (error) {
    if (error instanceof ResourceInUseException) return false;
    throw error;
  }
}

/** Tries again for a few seconds, because the container may still be starting. */
async function createTableWhenReady(): Promise<boolean> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await createTable();
    } catch (error) {
      if (attempt === MAX_ATTEMPTS) throw error;
      await wait(1000);
    }
  }
}

if (await createTableWhenReady()) {
  await client.send(
    new UpdateTimeToLiveCommand({
      TableName: tableName,
      TimeToLiveSpecification: { AttributeName: 'expiresAt', Enabled: true },
    }),
  );
  console.log(`Created table ${tableName}`);
} else {
  console.log(`Table ${tableName} already exists`);
}
