/**
 * Code-only configuration for DocuShrink.
 * Modify settings, API endpoints, limits, and Google AdSense credentials here.
 */

export const APP_CONFIG = {
  // Processing Limits (Prevents browser OOM crashes on huge files like 188 MB)
  LIMITS: {
    MAX_FILE_SIZE_MB: 60, // Maximum supported size per file in browser (60 MB)
    MAX_FILE_SIZE_BYTES: 60 * 1024 * 1024,
    MAX_TOTAL_QUEUE_MB: 120, // Maximum aggregate size for merge queue (120 MB)
    MAX_TOTAL_QUEUE_BYTES: 120 * 1024 * 1024,
    MAX_QUEUE_FILES: 30, // Maximum number of files in single merge queue
  },

  // Backend API configuration (when delegating processing to your backend)
  API: {
    useCustomApi: false, // Set to true when your backend API is ready
    baseUrl: 'https://api.example.com', // Your backend API root URL
    mergeEndpoint: '/api/merge',
    compressEndpoint: '/api/compress',
    authToken: '', // Optional Bearer token
  },

  // Google AdSense Configuration
  ADS: {
    showAds: true,
    publisherId: 'ca-pub-9906587605024112', // Your Google AdSense Publisher ID
    bannerSlotId: '4960611111',
    inFeedSlotId: '8209736779',
    interstitialSlotId: '7447319444', // Full-screen Interstitial Ad Slot
    testMode: false, // Live Google AdSense impressions enabled
    interstitialDurationSeconds: 5, // Countdown duration before file download initiates
  },
} as const;
