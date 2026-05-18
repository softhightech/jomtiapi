import { authenticate } from "../../shopify.server";

export async function action({ request }) {
  try {
    const { admin } = await authenticate.admin(request);
    
    if (request.method !== "POST") {
      return new Response(JSON.stringify({ error: "Method not allowed" }), {
        status: 405,
        headers: { "Content-Type": "application/json" },
      });
    }
    
    const { productId, type, lang } = await request.json();
    
    // Get product details from Shopify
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
    
    // Generate description using AI
    const prompt = type === "short" 
      ? `Generate a detailed SEO-friendly product short description for the following product:

Product name: ${product.title}
Language: ${lang}
Provide a short summary (1-2 sentences, around 800 characters).`
      : `Generate a detailed SEO-friendly product description for the following product:

Product name: ${product.title}
Language: ${lang}
Provide a detailed paragraph (around 21844 characters).`;
    
    const aiResponse = await callAI(prompt);
    
    if (!aiResponse) {
      return new Response(JSON.stringify({ error: "AI generation failed" }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      });
    }
    
    // Update product in Shopify with generated description
    let updateResult;
    
    if (type === "short") {
      updateResult = await admin.graphql(
        `#graphql
        mutation updateProduct($input: ProductInput!) {
          productUpdate(input: $input) {
            product {
              id
              description
            }
            userErrors {
              field
              message
            }
          }
        }`,
        {
          variables: {
            input: {
              id: productId,
              description: aiResponse.substring(0, 800)
            }
          }
        }
      );
    } else {
      updateResult = await admin.graphql(
        `#graphql
        mutation updateProduct($input: ProductInput!) {
          productUpdate(input: $input) {
            product {
              id
              descriptionHtml
            }
            userErrors {
              field
              message
            }
          }
        }`,
        {
          variables: {
            input: {
              id: productId,
              descriptionHtml: `<p>${aiResponse}</p>`
            }
          }
        }
      );
    }
    
    const updateJson = await updateResult.json();
    
    if (updateJson.data?.productUpdate?.userErrors?.length > 0) {
      return new Response(JSON.stringify({ 
        error: updateJson.data.productUpdate.userErrors[0].message 
      }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }
    
    return new Response(JSON.stringify({ 
      success: true,
      description: aiResponse 
    }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
    
  } catch (error) {
    console.error("Error generating description:", error);
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}

async function callAI(prompt) {
  const apiKey = process.env.OPENROUTER_API_KEY || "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";
  
  const url = "https://openrouter.ai/api/v1/chat/completions";
  
  const payload = {
    model: "mistralai/mistral-7b-instruct",
    messages: [
      { role: "user", content: prompt }
    ],
    max_tokens: 500,
    temperature: 0.7
  };
  
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`,
        "HTTP-Referer": process.env.SHOPIFY_APP_URL || "https://localhost:3000",
        "X-Title": "Shopify AI Description Generator"
      },
      body: JSON.stringify(payload)
    });
    
    const data = await response.json();
    
    if (!data || !data.choices || !data.choices[0] || !data.choices[0].message) {
      console.error("AI API error:", data);
      return null;
    }
    
    return data.choices[0].message.content;
  } catch (error) {
    console.error("Error calling AI:", error);
    return null;
  }
}