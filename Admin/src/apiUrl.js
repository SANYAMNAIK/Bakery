export const API_BASE_URL = (process.env.REACT_APP_API_URL || 'http://localhost:5000').replace(/\/+$/, '');

export function productImageUrl(image) {
    return image?.startsWith('/api/user/shop/products/') ? `${API_BASE_URL}${image}` : image;
}
