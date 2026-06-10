import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import * as dotenv from "dotenv";

dotenv.config();

const ai = new GoogleGenAI({ 
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Middleware to parse large JSON limits if uploading base64 PDFs
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));

  // API routes FIRST
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  app.get("/api/gazin-image/:sku", async (req, res) => {
    try {
      const { sku } = req.params;
      
      // Step 1: Pre-flight request to get session cookie and transaction token
      const homeRes = await fetch("https://galeria.gazinsemijoias.com.br/");
      const homeHtml = await homeRes.text();
      const cookies = homeRes.headers.get('set-cookie');
      let cookieHeader = "";
      if (cookies) {
        const match = cookies.match(/PHPSESSID=([^;]+)/);
        if (match) {
          cookieHeader = `PHPSESSID=${match[1]}`;
        }
      }
      
      let token = "5e6db6568860b976ddc1ac90d256147c";
      const tkMatch = homeHtml.match(/request\.tk\s*=\s*['"]([^'"]+)['"]/);
      if (tkMatch) {
          token = tkMatch[1];
      }

      // Step 2: Query API
      const response = await fetch("https://galeria.gazinsemijoias.com.br/transaction/Images/listImages", {
        method: "POST",
        headers: {
          "content-type": "text/json",
          "origin": "https://galeria.gazinsemijoias.com.br",
          "referer": "https://galeria.gazinsemijoias.com.br/",
          "x-requested-with": "XMLHttpRequest",
          "cookie": cookieHeader,
          "transaction-token": token
        },
        body: JSON.stringify({
          busca: ` ${sku}`,
          pag: 1,
          prp: 12
        })
      });
      
      const data = await response.json();
      if (data?.data?.results && data.data.results.length > 0) {
        const result = data.data.results.find((r: any) => r.sku === sku || (r.sku && r.sku.includes(sku))) || data.data.results[0];
        if (result.thumbnail) {
          const imageUrl = `https://galeria.gazinsemijoias.com.br/public/images/product/${result.thumbnail}`;
          return res.json({ imageUrl });
        }
      }
      res.status(404).json({ error: "Image not found" });
    } catch (e: any) {
      console.error(e);
      res.status(500).json({ error: "Failed to fetch image" });
    }
  });

  app.post("/api/generate-description", async (req, res) => {
    try {
      const { name, imageUrl } = req.body;
      let prompt = `Como um especialista em semijoias, escreva uma descrição curta, elegante e persuasiva no formato de no máximo 3 frases para a peça: "${name}". 
Regras importantes:
- O texto deve ser em português do Brasil e focar em encantar clientes que compram semijoias.
- Se o nome contiver palavras como "Dourado", "Dourada" ou "Ouro", destaque que a peça possui um belíssimo "Banho de Ouro 18k".
- Se o nome contiver "Branco", "Branca" ou "Ródio", destaque o sofisticado "Banho de Ródio".`;
      
      let contents: any[] = [{ text: prompt }];

      if (imageUrl) {
        // We could fetch the image, but maybe just using the name is enough if we don't have the image bytes locally. 
        // Actually since we only have the URL, we'd have to download it to pass it to gemini. Let's just use the name for now.
      }

      let response;
      const modelsToTry = ["gemini-3.5-flash", "gemini-3.1-pro-preview"];
      let lastError: any = null;

      for (const modelName of modelsToTry) {
        try {
          response = await ai.models.generateContent({
            model: modelName,
            contents: contents,
          });
          lastError = null;
          break;
        } catch (e: any) {
          console.warn(`Model ${modelName} failed`, e);
          lastError = e;
        }
      }

      if (lastError || !response) {
        throw lastError;
      }

      res.json({ description: response.text });
    } catch (e: any) {
      console.error(e);
      res.status(500).json({ error: "Failed to generate description" });
    }
  });

  app.post("/api/extract-invoice", async (req, res) => {
    try {
      const { pdfBase64, pdfMimeType } = req.body;
      
      if (!pdfBase64) {
        return res.status(400).json({ error: "No PDF provided" });
      }

      // Remove the prefix "data:application/pdf;base64," if present
      const base64Data = pdfBase64.replace(/^data:application\/pdf;base64,/, "");

      let response;
      const modelsToTry = ["gemini-3.5-flash", "gemini-3.1-pro-preview"];
      let lastError: any = null;

      for (const modelName of modelsToTry) {
        try {
          response = await ai.models.generateContent({
            model: modelName,
            contents: [
              {
                inlineData: {
                  data: base64Data,
                  mimeType: pdfMimeType || "application/pdf",
                },
              },
              {
                text: "Extract the list of jewelry or products from this invoice. Return an array of objects. Each object should have 'sku' (optional string, generate one or leave empty if not present), 'name' (string, the product name/description), 'rawCost' (number, the unit cost). Do not include any text outside of the JSON.",
              },
            ],
            config: {
              responseMimeType: "application/json",
              responseSchema: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    sku: {
                      type: Type.STRING,
                      description: "SKU or product code. Generate 'GERAR' if not present.",
                    },
                    name: {
                      type: Type.STRING,
                      description: "Name of the jewelry piece or product.",
                    },
                    rawCost: {
                      type: Type.NUMBER,
                      description: "Unit cost of the piece.",
                    },
                  },
                  required: ["name", "rawCost"],
                },
              },
            },
          });
          // If we succeed, break out of loop
          lastError = null;
          break;
        } catch (e: any) {
          console.warn(`Model ${modelName} failed`, e);
          lastError = e;
        }
      }

      if (lastError || !response) {
        throw lastError;
      }

      const extractedData = JSON.parse(response.text || "[]");
      res.json({ products: extractedData });
    } catch (e: any) {
      console.error(e);
      res.status(500).json({ error: e.message || "Failed to extract invoice" });
    }
  });

  app.post("/api/search-by-image", async (req, res) => {
    try {
      const { imageBase64, mimeType, catalog } = req.body;
      
      if (!imageBase64 || !catalog) {
        return res.status(400).json({ error: "Missing image or catalog" });
      }

      const base64Data = imageBase64.replace(/^data:image\/\w+;base64,/, "");

      let prompt = `Analise a imagem desta joia com cuidado. Abaixo está a lista do meu catálogo (SKU, Nome, Categoria e Descrição opcional). 
Encontre qual peça do catálogo mais se parece com a imagem. Pode ser que a imagem não seja idêntica, mas encontre a mais próxima (considere cor do metal - se é dourado ou prata/ródio, tipo da peça se é anel, pulseira, colar, tipo de pedra, etc).
Retorne APENAS UMA STRING com o SKU exato da peça correspondente. Se você tiver certeza absoluta de que nenhuma peça se parece minimamente com a imagem, retorne a string "NENHUM". NÃO retorne nenhum outro texto, apenas o SKU ou "NENHUM".

Catálogo:
${catalog.map((p: any) => `- SKU: ${p.sku} | NOME: ${p.name} | CATEGORIA: ${p.categoryName || ''}`).join("\n")}`;

      const contents = [
        {
          role: "user",
          parts: [
            { text: prompt },
            {
              inlineData: {
                data: base64Data,
                mimeType: mimeType || "image/jpeg",
              },
            },
          ],
        },
      ];

      let response;
      const modelsToTry = ["gemini-3.5-flash", "gemini-3.1-pro-preview"];
      let lastError: any = null;

      for (const modelName of modelsToTry) {
        try {
          response = await ai.models.generateContent({
            model: modelName,
            contents: contents,
          });
          lastError = null;
          break;
        } catch (e: any) {
          console.warn(`Model ${modelName} failed`, e);
          lastError = e;
        }
      }

      if (lastError || !response) {
        throw lastError;
      }

      res.json({ sku: response.text.trim() });
    } catch (e: any) {
      console.error(e);
      res.status(500).json({ error: "Failed to search by image" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*all', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
