import { useState, useEffect } from "react";
import {
  Page,
  Card,
  TextField,
  Button,
  Select,
  DataTable,
  Layout,
  BlockStack,
  InlineStack,
  Badge,
  Text,
  Spinner,
  Modal,
  Toast,
  Frame
} from "@shopify/polaris";

export default function JomtiPage() {

  const [apiKey, setApiKey] = useState("");
  const [selectedLang, setSelectedLang] = useState("en");
  const [products, setProducts] = useState([]);

  const [isLoading, setIsLoading] = useState({});
  const [selectedProduct, setSelectedProduct] = useState(null);

  const [modalActive, setModalActive] = useState(false);

  const [toastActive, setToastActive] = useState(false);
  const [toastContent, setToastContent] = useState("");
  const [toastError, setToastError] = useState(false);

  useEffect(() => {
    loadProducts();
    loadSettings();
  }, []);

  const showToast = (content, error = false) => {
    setToastContent(content);
    setToastError(error);
    setToastActive(true);
  };

  const loadProducts = async () => {

    setIsLoading((prev) => ({ ...prev, products: true }));

    try {

      const response = await fetch("/api/products", {
        credentials: "include"
      });

      const data = await response.json();

      if (data.products) {
        setProducts(data.products);
      }

    } catch (error) {

      showToast("Failed to load products", true);

    } finally {

      setIsLoading((prev) => ({ ...prev, products: false }));

    }
  };

  const loadSettings = async () => {

    try {

      const response = await fetch("/api/jomti-settings", {
        credentials: "include"
      });

      const data = await response.json();

      if (data.apiKey) setApiKey(data.apiKey);
      if (data.lang) setSelectedLang(data.lang);

    } catch (error) {

      console.error("Settings error:", error);

    }
  };

  const saveSettings = async () => {

    try {

      const response = await fetch("/api/jomti-settings", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          apiKey,
          lang: selectedLang
        })
      });

      if (response.ok) {

        showToast("Settings saved");

      } else {

        showToast("Save failed", true);

      }

    } catch (error) {

      showToast("Save failed", true);

    }
  };

  const generateDescription = async (productId, type) => {

    setIsLoading((prev) => ({
      ...prev,
      [`${productId}-${type}`]: true
    }));

    try {

      const response = await fetch("/api/generate-description", {

        method: "POST",

        headers: {
          "Content-Type": "application/json"
        },

        body: JSON.stringify({
          productId,
          type,
          lang: selectedLang
        })
      });

      const data = await response.json();

      if (data.success) {

        showToast("Description generated");

        loadProducts();

      } else {

        showToast(data.error || "Generation failed", true);

      }

    } catch (error) {

      showToast("Generation failed", true);

    } finally {

      setIsLoading((prev) => ({
        ...prev,
        [`${productId}-${type}`]: false
      }));

    }
  };

  const sendToJomti = (product) => {

    setSelectedProduct(product);
    setModalActive(true);

  };

  const confirmSendToJomti = async () => {

    setModalActive(false);

    try {

      const response = await fetch("/api/send-to-jomti", {

        method: "POST",

        headers: {
          "Content-Type": "application/json"
        },

        body: JSON.stringify({
          productId: selectedProduct.id,
          apiKey,
          lang: selectedLang
        })
      });

      const data = await response.json();

      if (data.success) {

        showToast("Product sent to Jomti");

      } else {

        showToast("Send failed", true);

      }

    } catch (error) {

      showToast("Send failed", true);

    }
  };

  const getDescriptionLength = (product, type) => {

    if (type === "short") {

      return product.description
        ? product.description.length
        : 0;

    }

    return product.descriptionHtml
      ? product.descriptionHtml.replace(/<[^>]*>/g, "").length
      : 0;

  };

  const getStatusColor = (length) => {

    if (length < 10) return "critical";
    if (length < 40) return "warning";
    if (length < 200) return "success";

    return "info";

  };

  const rows = products.map((product) => [

    <Text variant="bodyMd" fontWeight="bold">
      {product.title}
    </Text>,

    <Badge tone={getStatusColor(getDescriptionLength(product, "short"))}>
      {getDescriptionLength(product, "short")} chars
    </Badge>,

    <Badge tone={getStatusColor(getDescriptionLength(product, "full"))}>
      {getDescriptionLength(product, "full")} chars
    </Badge>,

    <InlineStack gap="200">

      <Button
        size="slim"
        loading={isLoading[`${product.id}-short`]}
        onClick={() => generateDescription(product.id, "short")}
      >
        Short
      </Button>

      <Button
        size="slim"
        loading={isLoading[`${product.id}-full`]}
        onClick={() => generateDescription(product.id, "full")}
      >
        Full
      </Button>

      <Button
        variant="primary"
        size="slim"
        onClick={() => sendToJomti(product)}
      >
        Send
      </Button>

    </InlineStack>

  ]);

  if (isLoading.products) {

    return (

      <Page title="AI Description Generator">

        <Card>
          <div style={{ padding: "40px", textAlign: "center" }}>
            <Spinner />
          </div>
        </Card>

      </Page>

    );

  }

  return (

    <Frame>

      {toastActive && (
        <Toast
          content={toastContent}
          error={toastError}
          onDismiss={() => setToastActive(false)}
        />
      )}

      <Page
        title="AI Description Generator"
        primaryAction={{
          content: "Save Settings",
          onAction: saveSettings
        }}
      >

        <Layout>

          <Layout.Section>

            <Card>

              <BlockStack gap="400">

                <Text variant="headingMd">
                  AI Settings
                </Text>

                <TextField
                  label="Jomti API Key"
                  value={apiKey}
                  onChange={setApiKey}
                />

                <Select
                  label="Language"
                  options={[
                    { label: "English", value: "en" },
                    { label: "French", value: "fr" },
                    { label: "Spanish", value: "es" }
                  ]}
                  value={selectedLang}
                  onChange={setSelectedLang}
                />

              </BlockStack>

            </Card>

          </Layout.Section>

          <Layout.Section>

            <Card>

              <DataTable
                columnContentTypes={[
                  "text",
                  "text",
                  "text",
                  "text"
                ]}
                headings={[
                  "Product",
                  "Short Description",
                  "Full Description",
                  "Actions"
                ]}
                rows={rows}
              />

            </Card>

          </Layout.Section>

        </Layout>

      </Page>

      <Modal
        open={modalActive}
        onClose={() => setModalActive(false)}
        title="Send product to Jomti"
        primaryAction={{
          content: "Send",
          onAction: confirmSendToJomti
        }}
        secondaryActions={[
          {
            content: "Cancel",
            onAction: () => setModalActive(false)
          }
        ]}
      >

        <Modal.Section>

          <Text>

            Send "{selectedProduct?.title}" to Jomti?

          </Text>

        </Modal.Section>

      </Modal>

    </Frame>

  );

}



/*import { useState, useEffect, useCallback } from "react";
import {
  Page,
  Card,
  TextField,
  Button,
  Select,
  DataTable,
  Banner,
  Layout,
  BlockStack,
  InlineStack,
  Badge,
  Text,
  Pagination,
  Spinner,
  Modal,
  Toast,
  Frame
} from "@shopify/polaris";
import { useAppBridge } from "@shopify/app-bridge-react";


export default function JomtiPage() {
  const shopify = useAppBridge();
  const [apiKey, setApiKey] = useState("");
  const [selectedLang, setSelectedLang] = useState("en");
  const [products, setProducts] = useState([]);
  const [isLoading, setIsLoading] = useState({});
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [modalActive, setModalActive] = useState(false);
  const [toastActive, setToastActive] = useState(false);
  const [toastContent, setToastContent] = useState("");
  const [toastError, setToastError] = useState(false);
  const [shop, setShop] = useState("");

  // Load products and settings on mount
  useEffect(() => {
    loadProducts();
    loadSettings();
  }, []);

  const loadProducts = async () => {
    setIsLoading(prev => ({ ...prev, products: true }));
    try {
      const response = await fetch("/api/products");
      const data = await response.json();
      if (data.products) {
        setProducts(data.products);
      }
    } catch (error) {
      showToast("Failed to load products", true);
    } finally {
      setIsLoading(prev => ({ ...prev, products: false }));
    }
  };

  const loadSettings = async () => {
    try {
      const response = await fetch("/api/jomti-settings");
      const data = await response.json();
      if (data.apiKey) setApiKey(data.apiKey);
      if (data.lang) setSelectedLang(data.lang);
      if (data.shop) setShop(data.shop);
    } catch (error) {
      console.error("Failed to load settings:", error);
    }
  };

  const saveSettings = async () => {
    try {
      const response = await fetch("/api/jomti-settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ apiKey, lang: selectedLang }),
      });
      
      if (response.ok) {
        showToast("Settings saved successfully");
      } else {
        showToast("Failed to save settings", true);
      }
    } catch (error) {
      showToast("Failed to save settings", true);
    }
  };

  const languageOptions = [
    { label: "English", value: "en" },
    { label: "French", value: "fr" },
    { label: "Spanish", value: "es" },
    { label: "German", value: "de" },
    { label: "Italian", value: "it" },
  ];

  const generateDescription = async (productId, type) => {
    setIsLoading(prev => ({ ...prev, [`${productId}-${type}`]: true }));
    
    try {
      const response = await fetch("/api/generate-description", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          productId, 
          type,
          lang: selectedLang 
        }),
      });
      
      const data = await response.json();
      
      if (response.ok && data.success) {
        showToast(`${type === "short" ? "Short" : "Full"} description generated successfully`);
        // Refresh products to show updated description
        loadProducts();
      } else {
        showToast(data.error || "Generation failed", true);
      }
    } catch (error) {
      showToast("Failed to generate description", true);
    } finally {
      setIsLoading(prev => ({ ...prev, [`${productId}-${type}`]: false }));
    }
  };

  const sendToJomti = async (product) => {
    setSelectedProduct(product);
    setModalActive(true);
  };

  const confirmSendToJomti = async () => {
    if (!selectedProduct) return;
    
    setIsLoading(prev => ({ ...prev, [`send-${selectedProduct.id}`]: true }));
    setModalActive(false);
    
    try {
      const response = await fetch("/api/send-to-jomti", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          productId: selectedProduct.id,
          apiKey,
          lang: selectedLang 
        }),
      });
      
      const data = await response.json();
      
      if (response.ok && data.success) {
        showToast("Product sent to Jomti successfully");
      } else {
        showToast(data.error || "Failed to send product", true);
      }
    } catch (error) {
      showToast("Failed to send product", true);
    } finally {
      setIsLoading(prev => ({ ...prev, [`send-${selectedProduct.id}`]: false }));
      setSelectedProduct(null);
    }
  };

  const showToast = (content, error = false) => {
    setToastContent(content);
    setToastError(error);
    setToastActive(true);
  };

  const getDescriptionLength = (product, type) => {
    if (type === "short") {
      return product.description ? product.description.length : 0;
    } else {
      return product.descriptionHtml ? product.descriptionHtml.replace(/<[^>]*>/g, '').length : 0;
    }
  };

  const getStatusBadge = (length) => {
    if (length < 10) {
      return <Badge tone="critical">Missing</Badge>;
    } else if (length < 40) {
      return <Badge tone="warning">Short</Badge>;
    } else if (length < 200) {
      return <Badge tone="success">Good</Badge>;
    } else {
      return <Badge tone="info">Excellent</Badge>;
    }
  };

  const getStatusColor = (length) => {
    if (length < 10) return "critical";
    if (length < 40) return "warning";
    if (length < 200) return "success";
    return "info";
  };

  const rows = products.map(product => [
    <Text variant="bodyMd" as="span" fontWeight="bold">{product.title}</Text>,
    <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
      <Badge tone={getStatusColor(getDescriptionLength(product, "short"))}>
        {getDescriptionLength(product, "short")} chars
      </Badge>
    </div>,
    <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
      <Badge tone={getStatusColor(getDescriptionLength(product, "full"))}>
        {getDescriptionLength(product, "full")} chars
      </Badge>
    </div>,
    <InlineStack gap="200">
      <Button
        size="slim"
        onClick={() => generateDescription(product.id, "short")}
        loading={isLoading[`${product.id}-short`]}
        disabled={isLoading[`${product.id}-short`]}
      >
        Short
      </Button>
      <Button
        size="slim"
        onClick={() => generateDescription(product.id, "full")}
        loading={isLoading[`${product.id}-full`]}
        disabled={isLoading[`${product.id}-full`]}
      >
        Full
      </Button>
      <Button
        size="slim"
        variant="primary"
        onClick={() => sendToJomti(product)}
        loading={isLoading[`send-${product.id}`]}
        disabled={isLoading[`send-${product.id}`]}
      >
        Send
      </Button>
    </InlineStack>
  ]);

  if (isLoading.products) {
    return (
      <Page title="AI Description Generator">
        <Card>
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '400px' }}>
            <Spinner />
          </div>
        </Card>
      </Page>
    );
  }

  return (
    <AppProvider i18n={translations}>
      <Frame>
        {toastActive && (
          <Toast
            content={toastContent}
            error={toastError}
            onDismiss={() => setToastActive(false)}
          />
        )}
        
        <Page
          title="AI Description Generator - Jomti API"
          subtitle="Generate and send product descriptions using AI"
          primaryAction={{
            content: 'Save Settings',
            onAction: saveSettings,
          }}
        >
          // {/* Rest of your component }
          <Layout>
            <Layout.Section>
              <Card>
                <BlockStack gap="400">
                  <Text variant="headingMd" as="h6">AI Settings</Text>
                  
                  <TextField
                    label="Jomti API Key"
                    value={apiKey}
                    onChange={setApiKey}
                    autoComplete="off"
                    helpText="Enter your Jomti API key"
                  />
                  
                  <Select
                    label="Language"
                    options={languageOptions}
                    onChange={setSelectedLang}
                    value={selectedLang}
                  />
                </BlockStack>
              </Card>
            </Layout.Section>

            <Layout.Section>
              <Card>
                <BlockStack gap="400">
                  <Text variant="headingMd" as="h6">Products</Text>
                  
                  <DataTable
                    columnContentTypes={['text', 'text', 'text', 'text']}
                    headings={['Product Name', 'Short Description', 'Full Description', 'Actions']}
                    rows={rows}
                    footerContent={`Total: ${products.length} products`}
                  />
                </BlockStack>
              </Card>
            </Layout.Section>
          </Layout>

          <Modal
            open={modalActive}
            onClose={() => setModalActive(false)}
            title="Confirm Send to Jomti"
            primaryAction={{
              content: 'Send',
              onAction: confirmSendToJomti,
            }}
            secondaryActions={[
              {
                content: 'Cancel',
                onAction: () => setModalActive(false),
              },
            ]}
          >
            <Modal.Section>
              <BlockStack gap="400">
                <Text as="p">
                  Are you sure you want to send "{selectedProduct?.title}" to Jomti?
                </Text>
                <Text as="p" variant="bodyMd" tone="subdued">
                  This will send the product data including title, description, price, and images to your Jomti platform.
                </Text>
              </BlockStack>
            </Modal.Section>
          </Modal>
        </Page>
      </Frame>
    </AppProvider>
  );
}*/