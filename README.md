# NEXT JS

## pnpm Commands 
```bash
# Creates nextjs app
pnpm create next-app@latest 

# starts server
pnpm dev

# Add a brand-new package
pnpm add <package-name>
# Note: While pnpm install <pkg> technically works as an alias for adding packages

# installs all existing dependencies listed in your package.json file
pnpm install
```
learn more about [pnpm🔗](https://pnpm.io)

## .env
```bash
MONGODB_URI=mongodb://127.0.0.1:27017/learn-nextjs_js # Or use Atlas

# Required in production, min 32 chars. Generate: openssl rand -base64 48
SESSION_SECRET=secret

#Cloudinary
CLOUDINARY_CLOUD_NAME=name
CLOUDINARY_API_KEY=key
CLOUDINARY_API_SECRET=secret
```