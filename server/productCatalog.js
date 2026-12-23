const { getAdminDB } = require('./db');

const productImagePattern = /^data:(image\/[a-z0-9.+-]+);base64,/i;
const maxEncodedImageBytes = 4_250_000;

async function findProducts(filter = {}, { includeDetails = false } = {}) {
    const products = await getAdminDB().collection('product').aggregate([
        { $match: filter },
        {
            $project: {
                Pname: 1,
                Price: 1,
                Categoryid: 1,
                ...(includeDetails ? { Description: 1, Quantity: 1 } : {}),
                PImage: {
                    $let: {
                        vars: {
                            image: {
                                $cond: [{ $eq: [{ $type: '$PImage' }, 'string'] }, '$PImage', ''],
                            },
                        },
                        in: {
                            $cond: [
                                { $regexMatch: { input: '$$image', regex: productImagePattern } },
                                null,
                                '$$image',
                            ],
                        },
                    },
                },
            },
        },
    ]).toArray();
    for (const product of products) {
        if (product.PImage === null) product.PImage = `/api/user/shop/products/${product._id}/image`;
    }
    return products;
}

function isValidProductImage(image) {
    return typeof image === 'string' && (
        image === '' || (productImagePattern.test(image) && Buffer.byteLength(image) <= maxEncodedImageBytes)
    );
}

module.exports = { findProducts, isValidProductImage, productImagePattern };
