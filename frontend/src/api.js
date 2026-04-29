import axios from 'axios';

const api = axios.create({
    // Check Rider's console for your port! It is usually 5251 or 5000.
    baseURL: 'http://localhost:5251/api'
});

export default api;