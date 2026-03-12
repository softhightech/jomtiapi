import { authenticate } from "../../shopify.server";

export async function loader({ request }) {
  try {
    const { admin } = await authenticate.admin(request);
    
    // Fetch products from Shopify
    const response = await admin.graphql(
      `#graphql
      query {
        products(first: 50) {
          edges {
            node {
              id
              title
              handle
              description
              descriptionHtml
              productType
              vendor
              status
              variants(first: 1) {
                edges {
                  node {
                    price
                    sku
                  }
                }
              }
              images(first: 1) {
                edges {
                  node {
                    url
                    altText
                  }
                }
              }
            }
          }
        }
      }`
    );

    const responseJson = await response.json();
    
    // Extract products from the response
    const products = responseJson.data?.products?.edges?.map(edge => edge.node) || [];
    
    return new Response(JSON.stringify({ products }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error fetching products:", error);
    return new Response(JSON.stringify({ error: "Failed to fetch products" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}