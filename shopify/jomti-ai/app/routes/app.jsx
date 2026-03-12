import { AppProvider } from "@shopify/polaris";
import translations from "@shopify/polaris/locales/en.json";
import { Outlet } from "react-router-dom";
import { useEffect } from "react";

export default function AppLayout() {
  useEffect(() => {
    // Dynamically set shop from URL if in embedded context
    const params = new URLSearchParams(window.location.search);
    const shop = params.get("shop");
    if (shop) {
      let metaTag = document.querySelector('meta[name="shopify-shop"]');
      if (!metaTag) {
        metaTag = document.createElement("meta");
        metaTag.setAttribute("name", "shopify-shop");
        document.head.appendChild(metaTag);
      }
      metaTag.setAttribute("content", shop);
    }
  }, []);

  return (
    <AppProvider i18n={translations}>
      <Outlet />
    </AppProvider>
  );
}
// import { Outlet, useLoaderData, useRouteError } from "react-router";
// import { boundary } from "@shopify/shopify-app-react-router/server";
// import { AppProvider } from "@shopify/shopify-app-react-router/react";
// import { authenticate } from "../shopify.server";

// export const loader = async ({ request }) => {
//   await authenticate.admin(request);

//   // eslint-disable-next-line no-undef
//   return { apiKey: process.env.SHOPIFY_API_KEY || "" };
// };

// export default function App() {
//   const { apiKey } = useLoaderData();

//   return (
//     <AppProvider embedded apiKey={apiKey}>
//       <s-app-nav>
//         <s-link href="/app/jomti">Jomti AI</s-link>
//       </s-app-nav>
//       <Outlet />
//     </AppProvider>
//   );
// }

// // Shopify needs React Router to catch some thrown responses, so that their headers are included in the response.
// export function ErrorBoundary() {
//   return boundary.error(useRouteError());
// }

// export const headers = (headersArgs) => {
//   return boundary.headers(headersArgs);
// };
