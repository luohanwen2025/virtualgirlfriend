import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { uploadToR2, generateKey } from '../services/r2.js';
import { CHARACTERS } from '../services/seedCharacters.js';

const prisma = new PrismaClient();

const ARK_IMAGE_URL = 'https://ark.cn-beijing.volces.com/api/v3/images/generations';

async function generateImage(prompt) {
  const res = await fetch(ARK_IMAGE_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${process.env.ARK_IMAGE_API_KEY}`,
    },
    body: JSON.stringify({
      model: process.env.ARK_IMAGE_MODEL || 'doubao-seedream-5-0-260128',
      prompt,
      response_format: 'url',
      size: '1920x1920',
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Image API error ${res.status}: ${text}`);
  }

  const data = await res.json();
  const tempUrl = data.data?.[0]?.url;
  if (!tempUrl) throw new Error('No image URL returned');

  const imgRes = await fetch(tempUrl);
  const buffer = Buffer.from(await imgRes.arrayBuffer());

  const key = generateKey('characters');
  const permanentUrl = await uploadToR2(buffer, key);
  return permanentUrl;
}

async function main() {
  for (const char of CHARACTERS) {
    const existing = await prisma.character.findUnique({ where: { id: char.id } });
    if (existing?.baseImageUrl) {
      console.log(`${char.name} already has base image, skipping`);
      continue;
    }

    const prompt = `写实风格正面半身照片，一个${char.appearance}的女生，${char.clothingStyle}，自然光线，对着镜头微笑，背景简洁，高质量人像摄影`;
    console.log(`Generating base image for ${char.name}...`);

    try {
      const imageUrl = await generateImage(prompt);
      await prisma.character.update({
        where: { id: char.id },
        data: { baseImageUrl: imageUrl },
      });
      console.log(`${char.name} done: ${imageUrl}`);
    } catch (err) {
      console.error(`${char.name} failed:`, err.message);
    }
  }
  await prisma.$disconnect();
}

main();
