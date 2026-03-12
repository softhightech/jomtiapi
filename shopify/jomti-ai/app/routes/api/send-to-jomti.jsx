import { authenticate } from "../../shopify.server";
import prisma from "../../db.server";

export async function action({ request }) {
  try {
    const { admin, session } = await authenticate.admin(request);
    
    if (request.method !== "POST") {
      return new Response(JSON.stringify({ error: "Method not allowed" }), {
        status: 405,
        headers: { "Content-Type": "application/json" },
      });
    }
    
    const { productId, apiKey, lang } = await request.json();
    
    if (!apiKey) {
      return new Response(JSON.stringify({ error: "API key is required" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }
    
    // Get complete product details from Shopify
    const response = await admin.graphql(
      `#graphql
      query getProduct($id: ID!) {
        product(id: $id) {
          id
          title
          description
          descriptionHtml
          productType
          vendor
          status
          variants(first: 10) {
            edges {
              node {
                price
                compareAtPrice
                sku
                inventoryQuantity
              }
            }
          }
          images(first: 5) {
            edges {
              node {
                url
                altText
                width
                height
              }
            }
          }
        }
      }`,
      {
        variables: {
          id: productId
        }
      }
    );
    
    const responseJson = await response.json();
    const product = responseJson.data?.product;
    
    if (!product) {
      return new Response(JSON.stringify({ error: "Product not found" }), {
        status: 404,
        headers: { "Content-Type": "application/json" },
      });
    }
    
    // Extract Shopify ID number from GID
    const shopifyId = productId.split("/").pop();
    
    // Prepare data for Jomti
    const jomtiData = {
      post_type: "market",
      title: product.title,
      reference: product.variants?.edges[0]?.node?.sku || shopifyId,
      desc: product.description || "",
      description_html: product.descriptionHtml || "",
      name: product.title,
      price: product.variants?.edges[0]?.node?.price || "0",
      image: product.images?.edges[0]?.node?.url || "",
      images: product.images?.edges.map(edge => edge.node.url) || [],
      vendor: product.vendor,
      product_type: product.productType,
      inventory: product.variants?.edges[0]?.node?.inventoryQuantity || 0,
      sku: product.variants?.edges[0]?.node?.sku || "",
      shopify_id: shopifyId,
      shop: session.shop,
      language: lang
    };
    
    // Send to Jomti Laravel backend
    const result = await sendToJomti(jomtiData, apiKey);
    
    if (result.success) {
      // Log the send in database
      await prisma.jomtiLog.create({
        data: {
          shop: session.shop,
          productId: productId,
          remoteId: result.remoteId,
          status: JSON.stringify(result.response),
          isSent: true
        }
      });
      
      return new Response(JSON.stringify({
        success: true,
        remoteId: result.remoteId,
        message: "Product sent successfully"
      }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    } else {
      return new Response(JSON.stringify({
        success: false,
        error: result.error || "Failed to send product"
      }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      });
    }
    
  } catch (error) {
    console.error("Error sending to Jomti:", error);
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}

async function sendToJomti(data, apiKey) {
  // Your Jomti Laravel backend URL
  const jomtiUrl = process.env.JOMTI_API_URL || "http://127.0.0.1:8000/api/v1/posts";
  
  try {
    const response = await fetch(jomtiUrl, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "Accept": "application/json"
      },
      body: JSON.stringify(data)
    });
    
    const responseBody = await response.text();
    let result;
    
    try {
      result = JSON.parse(responseBody);
    } catch (e) {
      result = { raw: responseBody };
    }
    
    const success = response.ok && (result.status === "success" || response.status >= 200 && response.status < 300);
    
    return {
      success,
      httpCode: response.status,
      remoteId: result?.post?.id || null,
      response: result,
      error: !success ? responseBody : null
    };
  } catch (error) {
    console.error("Error in sendToJomti:", error);
    return {
      success: false,
      error: error.message
    };
  }
}