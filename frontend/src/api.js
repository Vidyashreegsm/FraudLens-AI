
import axios from 'axios'

const api = axios.create({
  baseURL: 'http://127.0.0.1:8000',
  timeout: 10000,
})

export const getHealth = async () => {
  const response = await api.get('/health')
  return response.data
}

export const getTransactions = async () => {
  const response = await api.get('/api/v1/transactions')
  return response.data
}

export const predictTransaction = async (transaction) => {
  const response = await api.post('/api/v1/predict', transaction)
  return response.data
}

export default api
