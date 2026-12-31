import { validateBatch } from './lib/validation.js';

self.onmessage = ({ data }) => {
  try {
    self.postMessage({ type: 'complete', ...validateBatch(data.text) });
  } catch (error) {
    self.postMessage({ type: 'error', message: error.message || 'Unable to validate this input.' });
  }
};
