import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, GetCommand, ScanCommand } from '@aws-sdk/lib-dynamodb';
import type { Answers } from '@home-cover/shared';

/*
 * Lets tests look straight into the local table, without using the app's own code.
 * The settings come from .env.example, so this never reaches a real AWS account.
 */
const TableName = process.env.TABLE_NAME;
const table = DynamoDBDocumentClient.from(
  new DynamoDBClient({ endpoint: process.env.DYNAMODB_ENDPOINT }),
);

export async function getItem(pk: string) {
  const { Item } = await table.send(
    new GetCommand({ TableName, Key: { pk }, ConsistentRead: true }),
  );
  return Item;
}

/** The ids of every saved quote with this brand and these answers. */
export async function findQuoteIds(brand: string, answers: Answers): Promise<string[]> {
  const ids: string[] = [];
  let ExclusiveStartKey: Record<string, unknown> | undefined;
  do {
    const page = await table.send(
      new ScanCommand({
        TableName,
        ConsistentRead: true,
        FilterExpression: 'begins_with(pk, :quote) AND brand = :brand AND answers = :answers',
        ExpressionAttributeValues: { ':quote': 'QUOTE#', ':brand': brand, ':answers': answers },
        ExclusiveStartKey,
      }),
    );
    ids.push(...(page.Items ?? []).map((item) => String(item.pk).slice('QUOTE#'.length)));
    ExclusiveStartKey = page.LastEvaluatedKey;
  } while (ExclusiveStartKey);
  return ids;
}
