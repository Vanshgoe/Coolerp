
import cron from 'node-cron';
import { PrismaClient } from '@prisma/client';
import { HFService } from './hfService';

const prisma = new PrismaClient();

export const startCronJobs = () => {
    // Run every day at 8:00 AM
    cron.schedule('0 8 * * *', async () => {
        console.log('Running daily summary job...');
        try {
            // Fetch some data for context
            const overduePOs = await prisma.customerPurchaseOrder.count({
                where: {
                    dueDate: { lt: new Date() },
                    status: 'Pending'
                }
            });

            const lowStockProducts = await prisma.product.count({
                where: {
                    quantity: { lt: 10 } // simplified reorder level check
                }
            });

            // Generate summary with Hugging Face
            const prompt = `
                Generate a daily risk summary for the ERP system manager.
                Data:
                - Overdue Customer POs: ${overduePOs}
                - Low Stock Products: ${lowStockProducts}
                
                Highlight any risks and suggest actions. Keep it brief.
            `;

            const summary = await HFService.generateText(prompt);
            console.log('Daily Summary:', summary);

            // In a real app, we would email this or store in a notification table

        } catch (error) {
            console.error('Error running daily cron:', error);
        }
    });
};
