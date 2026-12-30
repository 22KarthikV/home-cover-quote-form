# DynamoDB table design

One table. Its only key is a string called `pk`. It holds two kinds of item.

| Item    | `pk`                    | Other fields                                                                            |
| ------- | ----------------------- | --------------------------------------------------------------------------------------- |
| Quote   | `QUOTE#<quote id>`      | `id`, `brand`, `answers`, `monthlyPricePence`, `breakdown`, `rulesVersion`, `expiresAt` |
| Request | `REQUEST#<request key>` | `quoteId`, `expiresAt`                                                                  |

- The quote ID is 16 random bytes in base64url form (22 characters).
- The request key is the UUID the browser makes for one submission.
- `expiresAt` is Unix time in seconds, 30 days after saving. It is the table's time-to-live field, so DynamoDB deletes both items some time after that.
- There are no other indexes, because every read uses `pk`.

## Saving a quote

1. Look for the request item. If it exists, go straight to the comparison in step 4. This way a repeated request gets its first quote even if the price rules have changed since. Otherwise work out the price on the server and make a random quote ID.
2. Put both items in one `TransactWriteItems` call. Each has the condition `attribute_not_exists(pk)`. Either both are saved or neither is.
3. If the transaction succeeds, return the new quote.
4. If it is cancelled because the request item already exists, read that item and then its quote, both with a consistent read.
   - Same brand and answers: return the first quote.
   - Different brand or answers: return 409.
5. If it is cancelled with `TransactionConflict`, another request was writing at that moment. Try again, a small fixed number of times.

## Opening a quote

1. Read `QUOTE#<id>` with `GetItem`.
2. No item: 404.
3. `expiresAt` is now or in the past: 410, even though the item is still there.
4. Otherwise return the saved quote. Never recalculate the price.

A quote that DynamoDB has already deleted gives 404, because nothing is left to show that it existed.

## Permissions

`dynamodb:GetItem` and `dynamodb:PutItem` on this table only.

## Known limits

- After 30 days DynamoDB deletes the two items separately. If only the quote is gone, repeating the original save gives an error until the request item is deleted too. The web app makes a new request key for each submission, so this needs a very late repeat.
- If neither item has been deleted yet, repeating a save after 30 days returns the first quote even though it has expired. Opening its link then says so.
- One save uses about 4 write units. The table has 10, so it can take 2 to 3 saves a second for a long time, plus short bursts. That is less than the API's limit of 10 requests a second, and was chosen to stay inside the AWS free allowance of 25.
