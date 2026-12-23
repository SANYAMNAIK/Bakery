const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';
const SHOP_URL = '/api/user/shop';

export async function fetchShopCatalog(signal) {
    const response = await fetch(`${API_BASE_URL}${SHOP_URL}/catalog`, { signal });
    if (!response.ok) throw new Error('Unable to load shop catalog');

    const products = await response.json();
    return products.map(product => ({
        ...product,
        PImage: product.PImage?.startsWith(`${SHOP_URL}/products/`)
            ? `${API_BASE_URL}${product.PImage}`
            : product.PImage,
    }));
}
