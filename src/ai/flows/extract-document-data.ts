'use server';
/**
 * @fileOverview An AI agent for extracting data from vehicle document photos.
 *
 * - extractDocumentData - A function that handles the document data extraction process.
 * - ExtractDocumentDataInput - The input type for the extractDocumentData function.
 * - ExtractDocumentDataOutput - The return type for the extractDocumentData function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

// Input schema
const ExtractDocumentDataInputSchema = z.object({
  photoDataUri: z
    .string()
    .describe(
      "A photo of a vehicle document, as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."
    ),
});
export type ExtractDocumentDataInput = z.infer<typeof ExtractDocumentDataInputSchema>;

// Output schema
const ExtractDocumentDataOutputSchema = z.object({
  documentType: z.string().describe('The type of the document (e.g., "Registration", "Insurance", "License"). If not identifiable, return "Other".'),
  expirationDate: z.string().optional().describe('The expiration date of the document in YYYY-MM-DD format, if available. Otherwise, omit this field.'),
});
export type ExtractDocumentDataOutput = z.infer<typeof ExtractDocumentDataOutputSchema>;

// Wrapper function to call the Genkit flow
export async function extractDocumentData(input: ExtractDocumentDataInput): Promise<ExtractDocumentDataOutput> {
  return extractDocumentDataFlow(input);
}

// Define the prompt for document data extraction
const extractDocumentDataPrompt = ai.definePrompt({
  name: 'extractDocumentDataPrompt',
  input: {schema: ExtractDocumentDataInputSchema},
  output: {schema: ExtractDocumentDataOutputSchema},
  prompt: `You are an expert at extracting information from vehicle documents.
Your task is to analyze the provided image of a vehicle document and extract the document type and its expiration date.

For the document type, identify it as accurately as possible (e.g., "Vehicle Registration", "Vehicle Insurance", "Driver's License", "Emission Certificate", "Inspection Report"). If you cannot identify a specific type, categorize it as "Other".

For the expiration date, if present, extract it and format it strictly as YYYY-MM-DD. If no expiration date is found, do not include the 'expirationDate' field in the output.

Analyze the following document:
Photo: {{media url=photoDataUri}}
`,
});

// Define the Genkit flow for document data extraction
const extractDocumentDataFlow = ai.defineFlow(
  {
    name: 'extractDocumentDataFlow',
    inputSchema: ExtractDocumentDataInputSchema,
    outputSchema: ExtractDocumentDataOutputSchema,
  },
  async (input) => {
    const {output} = await extractDocumentDataPrompt(input);
    if (!output) {
      throw new Error('Failed to extract document data.');
    }
    return output;
  }
);
