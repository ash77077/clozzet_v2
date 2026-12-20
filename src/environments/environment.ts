export const environment = {
  production: false,
  siteOrigin: 'http://localhost:4000',
  apiUrl: 'http://localhost:3000/api',
  socketUrl: 'http://localhost:3000',
  // Replace with your actual Cloudinary cloud name (from CLOUDINARY_CLOUD_NAME env var).
  cloudinaryCloudName: 'clozzet',
  features: {
    christmasTheme: false
  },
  googleAnalyticsId: 'G-XXXXXXXXXX',
  aiEnabled: false,
  anthropicApiKey: '',
  aiApiBase: 'http://localhost:3000/api/ai'
};
