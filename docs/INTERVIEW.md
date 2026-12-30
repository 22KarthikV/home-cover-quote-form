# Interview questions

## Pricing and rules

**1. How is a price worked out?**
The function takes the answers and a rules file, picks one amount for each answer, and adds them to the base price. It reads no files and saves nothing, so the same input always gives the same price. See `api/src/pricing.ts:4`.

**2. How do you add a brand without changing code?**
Add `api/rules/<brand>/v1.json`. The code reads every folder when it starts, so it has no list of brands. See `loadAllRules` at `api/src/rules.ts:7`. The build stops if a file does not match the schema in `shared/src/rules.ts`.

**3. Why pence instead of pounds?**
Computers cannot store most decimals exactly, so 0.1 + 0.2 is not exactly 0.3. Whole pence always add up. The breakdown lines are added at `api/src/pricing.ts:24`.

## Saving and reopening quotes

**4. What happens if someone double-clicks "Save"?**
The browser makes one key when the form is submitted (`web/src/App.tsx:60`) and sends it with every try. The server saves the quote and that key in one transaction, only if neither exists (`api/src/quotes.ts:102`). The second request finds the first quote and returns it.

**5. Why is looking for the key before saving not enough?**
Two requests can both look, both find nothing, and both save. The condition inside the transaction is what guarantees one quote. The first look, at `api/src/handler.ts:60`, only makes sure that a repeated request still gets its first quote if the rules changed in between.

**6. Why does a saved price not change when the rules do?**
The price, breakdown and rules version are saved with the quote, and `readQuote` returns them without calling the pricing function. See `api/src/quotes.ts:93`.

**7. DynamoDB deletes expired items itself. Why check the date too?**
It can delete them late, so an expired quote may still be in the table. `readQuote` compares the date on every read (`api/src/quotes.ts:97`), and the API answers 410, which means "gone".

## Web app

**8. Could someone change the price in their browser?**
Not the saved one. `POST /quotes` takes only the key, brand and answers, and the schema rejects any extra field such as a price (`shared/src/quote.ts:31`). The server works out the price itself at `api/src/handler.ts:66`.

## AWS and safety

**9. What can the Lambda function do in AWS?**
It can read and put items in this one table, and write its own logs. It cannot delete or list quotes. See `infra/template.yaml:59`. The condition at `api/src/quotes.ts:109` stops it replacing a saved quote. The API also limits request rates (line 42) and accepts browser calls only from the web app's address (line 34).

## Testing

**10. How do you know the prices are right?**
The expected prices were worked out by hand from the rules, not copied from the program, and each test shows its sum. See `api/src/pricing.test.ts`. A browser test then does the full journey with the real API and a local database (`tests/e2e/quote.spec.ts:44`).
