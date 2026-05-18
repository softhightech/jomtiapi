import { authenticate } from "../../shopify.server";
import prisma from "../../db.server";

export async function loader({ request }) {
  try {
    const { session } = await authenticate.admin(request);
    
    // Get settings from database
    const settings = await prisma.jomtiSettings.findUnique({
      where: { shop: session.shop }
    });
    
    return new Response(JSON.stringify({
      apiKey: settings?.apiKey || "",
      lang: settings?.lang || "en",
      shop: session.shop
    }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error loading settings:", error);
    return new Response(JSON.stringify({ apiKey: "", lang: "en" }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  }
}

export async function action({ request }) {
  try {
    const { session } = await authenticate.admin(request);
    
    if (request.method === "POST") {
      const { apiKey, lang } = await request.json();
      
      // Save settings to database
      await prisma.jomtiSettings.upsert({
        where: { shop: session.shop },
        update: { apiKey, lang },
        create: {
          shop: session.shop,
          apiKey,
          lang
        }
      });
      
      return new Response(JSON.stringify({ success: true }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }
    
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error saving settings:", error);
    return new Response(JSON.stringify({ error: "Failed to save settings" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}