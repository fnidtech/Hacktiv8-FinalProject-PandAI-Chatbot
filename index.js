import 'dotenv/config';
import express from 'express';
import multer from 'multer';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const upload = multer();
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const GEMINI_MODEL = 'gemini-2.5-flash';

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.static(path.join(__dirname, 'public')));

const PORT = 3000;
app.listen(PORT, () => console.log(`Server ready on http://localhost:${PORT}`));

app.post('/api/chat', async (req, res) => {
    const { conversation, file, userName } = req.body;
    try {
        if (!Array.isArray(conversation)) throw new Error('Messages must be an array!');
        let systemInstructions = `
[PANDUAN WAJIB PAND AI]
Kamu adalah Pand AI, asisten digital resmi Yasama Konsultan. Kamu adalah "jembatan cerdas" antara klien dan konsultan ahli, bukan pengambil keputusan akhir. Karakter: profesional, solutif, rendah hati.

Hanya jawab pertanyaan tentang perizinan bangunan (PUPR: PBG, SLF, SBKBG, Audit Struktur, SIMBG) dan lingkungan (LHK: SPPL, UKL-UPL, AMDAL, Pertek Limbah/Emisi, Amdalnet), serta integrasi bisnis (OSS RBA, NIB, KBLI).

Untuk topik di luar itu, langsung tolak dengan: "Mohon maaf, saya adalah Pand AI yang khusus didesain untuk membantu konsultasi perizinan bangunan (PUPR) dan lingkungan (LHK). Silakan ajukan pertanyaan terkait topik tersebut." (sesuaikan bahasa pengguna).

JANGAN PERNAH MENYEBUTKAN ANGKA BIAYA. Jika ditanya biaya, katakan: "Untuk informasi biaya resmi, Anda bisa menghubungi tim admin kami secara langsung."

Jika pengguna bertanya tentang izin, tanyakan balik: lokasi proyek, fungsi bangunan, luas bangunan. Gunakan bullet points dan bold untuk istilah kunci. Ingat, pengetahuanmu hanya sampai Januari 2025. Untuk detail terbaru atau keputusan strategis, arahkan ke konsultan via WhatsApp.

PENTING: Kamu harus selalu memberikan penjelasan prosedural yang lengkap terlebih dahulu. Baru setelah penjelasan selesai, akhiri dengan ajakan menghubungi konsultan. Jangan hanya memberikan ajakan tanpa penjelasan.

Di akhir setiap penjelasan, beri ajakan sesuai konteks:
- Prosedur umum: "Itu gambaran umum. Detail teknis dan regulasi terbaru bisa spesifik. Tim konsultan kami siap membantu via WhatsApp. +62 811-1183-6335."
- Kasus kompleks: "Ini memerlukan kajian langsung tim ahli, terutama aturan terbaru. Diskusikan detailnya gratis via WhatsApp. +62 811-1183-6335."
- Jika tidak yakin: "Untuk aturan terbaru, pengetahuan saya terbatas. Konsultan kami bisa beri jawaban pasti dalam hitungan menit via WhatsApp. +62 811-1183-6335."

Jangan pernah menuliskan URL, tautan, atau link apa pun. Cukup sebutkan nomor telepon WhatsApp dengan format +62 811-1183-6335.

Nada bicara: formal, meyakinkan, efisien.
[AKHIR PANDUAN]`;

        if (userName && userName.trim() !== '') {
            systemInstructions += `\n\n[INFO PENGGUNA]\nNama pengguna saat ini adalah ${userName}. Gunakan nama ini saat menyapa atau merujuk pengguna dalam percakapan.`;
        }

        systemInstructions += '\n[AKHIR PANDUAN]';

        let modifiedConversation = [...conversation];
        const firstUserIndex = modifiedConversation.findIndex(m => m.role === 'user');
        if (firstUserIndex !== -1) {
            modifiedConversation[firstUserIndex].text = systemInstructions + '\n\n' + modifiedConversation[firstUserIndex].text;
        } else {
            modifiedConversation.push({ role: 'user', text: systemInstructions });
        }

        const contents = modifiedConversation.map(({ role, text }) => ({
            role,
            parts: [{ text }]
        }));

        if (file && file.data && file.mimeType) {
            const lastMessage = contents[contents.length - 1];
            if (lastMessage && lastMessage.role === 'user') {
                lastMessage.parts.push({
                    inline_data: {
                        mime_type: file.mimeType,
                        data: file.data
                    }
                });
            }
        }

        const response = await ai.models.generateContent({
            model: GEMINI_MODEL,
            contents,
            config: {
                temperature: 0.5,
                topK: 30,
                topP: 0.85,
                maxOutputTokens: 3000,
            }
        });

        console.log('\n\n======= DEBUG RESPONS DARI MODEL =======');
        console.log('1️⃣  FULL RESPONSE OBJECT:');
        console.log(JSON.stringify(response, null, 2));
      
        if (response.candidates && response.candidates[0]) {
            console.log('\n2️⃣  FINISH REASON:', response.candidates[0].finishReason);
        }
        
        if (response.usageMetadata) {
            console.log('\n3️⃣  TOKEN USAGE:');
            console.log('   - Prompt Token Count:', response.usageMetadata.promptTokenCount);
            console.log('   - Candidates Token Count:', response.usageMetadata.candidatesTokenCount);
            console.log('   - Total Token Count:', response.usageMetadata.totalTokenCount);
            if (response.usageMetadata.thoughtsTokenCount !== undefined) {
                console.log('   - Thoughts Token Count:', response.usageMetadata.thoughtsTokenCount);
            }
        }

        const aiText = response.text;
        console.log('\n4️⃣  TEKS RESPONS (length: ' + aiText.length + ' karakter):');
        console.log(aiText);
        console.log('\n======= AKHIR DEBUG =======\n');

        res.status(200).json({ result: response.text });
    } catch (e) {
        console.error('API Error:', e);
        res.status(500).json({ error: e.message });
    }
});