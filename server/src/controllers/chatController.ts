
import { Request, Response } from 'express';
import { HFService } from '../services/hfService';
import { PDFService } from '../services/pdfService'; // Import PDFService
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export const chatWithAI = async (req: Request, res: Response) => {
    try {
        const userId = (req as Request & { user?: { id?: string } }).user?.id;
        if (!userId) {
            res.status(401).json({ error: 'Sign in to use Copilot.' });
            return;
        }
        const { message } = req.body;

        if (typeof message !== 'string' || !message.trim() || message.length > 4000) {
            res.status(400).json({ error: 'Enter a message of up to 4000 characters.' });
            return;
        }

        // 1. Intent Classification
        const intentPrompt = `
      Analyze the following user message and classify the intent into one of these categories:
      - CREATE_PO: User wants to create a purchase order.
      - QUERY_DATA: User wants to query data (e.g., "cheapest vendor", "total sales", "how many products").
      - DRAFT_PROPOSAL: User wants to draft a proposal or email.
      - GENERAL: General conversation or greeting.
      
      Message: "${message}"
      
      Respond with ONLY the category name.
    `;

        const normalized = message.trim().toLowerCase();
        if (/^(what can you help with|help|what can you do)[?.!]*$/.test(normalized)) {
            res.json({ response: 'I can count your products and vendors, find your cheapest product, and help draft purchase orders or emails.', intent: 'GENERAL', data: null });
            return;
        }

        let intent = 'GENERAL';
        if (!HFService.isConfigured()) {
            if (normalized.includes('cheapest') || normalized.includes('how many') || normalized.includes('count')) {
                intent = 'QUERY_DATA';
            } else {
                res.status(503).json({ error: 'AI drafting is unavailable until the administrator configures Hugging Face.' });
                return;
            }
        } else {
            try {
                intent = await HFService.generateText(intentPrompt);
            } catch (e) {
                console.error('Intent classification failed', e);
                res.status(503).json({ error: 'Copilot is temporarily unavailable. Please try again.' });
                return;
            }
        }

        const cleanedIntent = intent.trim().toUpperCase().replace(/[^A-Z_]/g, '');

        let responseText = '';
        let data: any = null;

        if (cleanedIntent === 'CREATE_PO') {
            const extractionPrompt = `
         Extract the following details from the message for a Purchase Order in JSON format:
         - vendorName (string, approximate match)
         - items (array of objects with 'productName', 'quantity')
         
         Message: "${message}"
       `;
            try {
                const extractedData = await HFService.generateJSON(extractionPrompt);
                data = extractedData;
                responseText = `I've prepared a draft PO for ${extractedData.vendorName || 'the vendor'}. Please confirm the details.`;
            } catch (e) {
                responseText = "I understood you want to create a PO, but I couldn't extract the details. Please specify vendor and items.";
            }

        } else if (cleanedIntent === 'QUERY_DATA') {
            if (message.toLowerCase().includes('cheapest')) {
                const products = await prisma.product.findMany({
                    where: { userId },
                    orderBy: { price: 'asc' },
                    take: 1,
                    include: { vendor: true }
                });
                if (products.length > 0) {
                    const p = products[0];
                    const vendorName = p.vendor?.userId === userId ? p.vendor.name : 'Unknown Vendor';
                    responseText = `The cheapest product is ${p.name} at $${p.price} from ${vendorName}.`;
                } else {
                    responseText = "No products found in the database.";
                }
            } else if (message.toLowerCase().includes('count') || message.toLowerCase().includes('how many')) {
                const productCount = await prisma.product.count({ where: { userId } });
                const vendorCount = await prisma.vendor.count({ where: { userId } });
                responseText = `You have ${productCount} products and ${vendorCount} vendors in the system.`;
            } else {
                // General query fallback
                responseText = await HFService.generateText(`
                User asked: "${message}". 
                You are an ERP assistant. Answer generally about how you can help query data, 
                or if it's a general question, answer it. 
                Mention that for specific data queries, I currently support finding the cheapest product and counting records.
            `);
            }

        } else if (cleanedIntent === 'DRAFT_PROPOSAL') {
            const proposalPrompt = `Draft a professional proposal or email based on: "${message}"`;
            const content = await HFService.generateText(proposalPrompt);

            try {
                const pdfPath = await PDFService.generateProposal({ content });
                responseText = `I've drafted the proposal for you. You can download it here: ${pdfPath}\n\nPreview:\n${content.substring(0, 200)}...`;
                data = { pdfUrl: pdfPath };
            } catch (e) {
                responseText = `I generated the text but failed to create the PDF. Here is the text:\n\n${content}`;
            }

        } else {
            responseText = await HFService.generateText(message);
        }

        res.json({
            response: responseText,
            intent: cleanedIntent,
            data: data
        });

    } catch (error) {
        console.error('Chat Error:', error);
        res.status(500).json({ error: 'Copilot is temporarily unavailable. Please try again.' });
    }
};
