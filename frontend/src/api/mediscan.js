import axios from 'axios';

// Single source of truth for the backend URL.
// Override at build/run time with REACT_APP_API_URL (see .env.example).
export const API_BASE =
  (process.env.REACT_APP_API_URL || 'http://localhost:8000').replace(/\/$/, '');

/** Turn any axios/network failure into a clean Error with a useful message. */
function normalizeError(error) {
  if (error.response) {
    // The backend responded with an error status.
    const detail =
      error.response.data?.detail ||
      error.response.data?.message ||
      `Server error (${error.response.status}).`;
    return new Error(detail);
  }
  if (error.request) {
    return new Error(
      `Could not reach the analysis server at ${API_BASE}. ` +
        'Make sure the backend is running.'
    );
  }
  return new Error(error.message || 'Unexpected error.');
}

/**
 * Send an image to the backend for multi-disease analysis.
 * @param {File} imageFile
 * @returns {Promise<object>} the prediction result
 */
export const predictImage = async (imageFile) => {
  const formData = new FormData();
  formData.append('file', imageFile);
  try {
    const response = await axios.post(`${API_BASE}/predict`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 120000, // model cold-start can be slow on first request
    });
    return response.data;
  } catch (error) {
    throw normalizeError(error);
  }
};

/** Fetch the catalogue of conditions the backend can report. */
export const getDiseases = async () => {
  try {
    const response = await axios.get(`${API_BASE}/diseases`, { timeout: 15000 });
    return response.data;
  } catch (error) {
    throw normalizeError(error);
  }
};

/** Health / model-load status. */
export const getHealth = async () => {
  try {
    const response = await axios.get(`${API_BASE}/health`, { timeout: 15000 });
    return response.data;
  } catch (error) {
    throw normalizeError(error);
  }
};
