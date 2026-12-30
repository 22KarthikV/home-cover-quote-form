# Deploy it yourself

The web app runs on Vercel and the API runs on AWS. This guide was checked against the AWS and Vercel documentation on 30 December 2026. **Nobody has run it on a real AWS account yet**, so screens may look a little different.

## What it costs

Small demo use should cost nothing, but AWS does not promise that.

- **New AWS accounts** choose a free plan or a paid plan. The [free plan](https://docs.aws.amazon.com/awsaccountbilling/latest/aboutv2/free-tier.html) does not charge you unless you upgrade. It ends after 6 months or when your credits run out. Choose this one if you can.
- **Lambda** has a monthly free allowance of 1 million requests.
- **DynamoDB** has a monthly free allowance of 25 read and 25 write units. This project uses 10 of each.
- **API Gateway** is free for 1 million calls a month for new customers, for 12 months. After that, it costs about $1 for each million calls.
- **Vercel's** Hobby plan is free for personal projects.

## 1. Set a budget alert first

1. Sign in to the AWS console and open **Billing and Cost Management**.
2. Choose **Budgets**, then **Create budget**.
3. Choose **Use a template (simplified)**, then **Zero spend budget**.
4. Enter your email address and choose **Create budget**.

AWS now emails you if you spend more than the free allowance. It is a warning only. It does not stop anything.

## 2. Install the tools

On Windows, do all of this inside [WSL](https://learn.microsoft.com/windows/wsl/install), because the build uses Linux commands.

- [Node.js](https://nodejs.org) 22.18 or newer
- [AWS CLI](https://docs.aws.amazon.com/cli/latest/userguide/getting-started-install.html), version 2.32.0 or newer
- [AWS SAM CLI](https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/install-sam-cli.html), the latest version

Then sign in. This opens your browser, and you do not need to create any access keys:

```bash
aws login
```

If it asks for a region, use `eu-west-2` (London). If you sign in as an IAM user, that user also needs the `SignInLocalDevelopmentAccess` policy. If SAM later says that it cannot find credentials, follow the steps for older tools on [this AWS page](https://docs.aws.amazon.com/cli/latest/userguide/cli-configure-sign-in.html).

Get the project:

```bash
git clone https://github.com/22KarthikV/home-cover-quote-form.git
```

```bash
cd home-cover-quote-form
```

## 3. Put the web app on Vercel

You need its address before you deploy the API.

**Already done for this repository.** The address is `https://home-cover-quote-form.vercel.app`, so go to step 4. The steps below are for starting again from nothing.

1. On GitHub, open **Settings**, **Applications**, **Vercel**, **Configure**. Under **Repository access**, add `home-cover-quote-form`.
2. In Vercel, choose **Add New**, **Project**, and import `home-cover-quote-form`. The build settings come from `vercel.json`, so leave them alone.
3. Under **Environment Variables**, add `VITE_DEFAULT_BRAND` with the value `maplewick`.
4. Choose **Deploy**, and copy the main address, for example `https://home-cover-quote-form.vercel.app`.

The form opens now, but asking for a price shows an error until step 5 is done.

## 4. Deploy the API to AWS

In the project folder:

```bash
npm ci
```

```bash
npm run build
```

```bash
sam deploy --guided --template-file infra/template.yaml
```

Answer the questions like this:

| Question                                        | Answer                                                       |
| ----------------------------------------------- | ------------------------------------------------------------ |
| Stack name                                      | `home-cover-quote-form`                                      |
| Region                                          | `eu-west-2`                                                  |
| WebOrigin                                       | your Vercel address, with `https://` and no slash at the end |
| Confirm changes before deploy                   | `y`                                                          |
| Allow SAM CLI to create IAM roles               | `y`                                                          |
| Disable rollback                                | `n`                                                          |
| A function has no authentication. Is this okay? | `y` each time, because the quote form is public              |
| Save arguments to a configuration file          | `y`                                                          |
| Configuration file and environment              | press Enter for each                                         |
| Deploy this changeset?                          | `y`. This comes last, after a list of what will be created   |

The wording can differ between SAM versions. When it finishes, copy the **ApiUrl** from the outputs.

## 5. Connect the two

1. In Vercel, open the project's **Settings**, **Environment Variables**.
2. Add `VITE_API_URL` with your ApiUrl, with no slash at the end.
3. Open **Deployments**, and choose **Redeploy** on the newest one. The address is built into the web app, so it needs a new build.

## 6. Check that it works

1. Open your Vercel address on your phone and get a price.
2. Save the quote, then open its link in a private window. The price should be the same.
3. Measure the response time with the steps in [RESULTS.md](RESULTS.md).

If the price fails, check that `WebOrigin` is exactly your Vercel address. Vercel's preview addresses do not work with the API, because it allows only the main one.

## Deploy a change later

A push to `main` updates the web app. The API needs both commands, in this order:

```bash
npm run build
```

```bash
sam deploy --template-file infra/template.yaml
```

Answer `y` when it asks to deploy the changeset.

## Delete everything

1. Delete the API, the function and the table, with all saved quotes:

   ```bash
   sam delete --stack-name home-cover-quote-form --region eu-west-2
   ```

2. SAM also made a storage bucket for its uploads. If you do not use SAM for anything else, open **CloudFormation** in the console and find the stack `aws-sam-cli-managed-default`. Empty its bucket in **S3**, then delete the stack.
3. The function's logs stay behind. In **CloudWatch**, **Log groups**, delete the group whose name starts with `/aws/lambda/home-cover-quote-form`.
4. In Vercel, open the project's **Settings**, scroll to the bottom, and choose **Delete Project**.
5. A day later, check in **Billing and Cost Management** that nothing is being charged. Keep the budget alert until then.
