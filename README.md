# KeyPals
A fun site to learn alphabets

## Hosting & Deployment

KeyPals is hosted on **AWS Amplify Gen 3** in `us-east-1` (static files are served globally through CloudFront CDN edge locations).

### First-Time Setup
1. Sign in to AWS CLI v2:
   ```bash
   aws login
   ```
2. Verify the local build:
   ```bash
   npm run build
   ```
3. Initialize the Amplify Gen 3 app (writes `amplify.jsonc` and creates `preview` and `production` environments):
   ```bash
   aws amplifygen3 create --name keypals --region us-east-1
   ```

### Deploying Updates
- **Preview environment:**
  ```bash
  npm run deploy:preview
  ```
- **Production environment:**
  ```bash
  npm run deploy:prod
  ```

