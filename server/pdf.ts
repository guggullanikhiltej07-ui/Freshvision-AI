import fs from 'node:fs';
import path from 'node:path';
import PDFDocument from 'pdfkit';
import type { InspectionRecord } from '../shared/types.ts';
import { GRADCAM_DIR, UPLOADS_DIR } from './store.ts';
import { resolveSafeFilePath } from './validation.ts';

function resolveRecordImagePath(imageUrl: string): string | null {
  if (!imageUrl) return null;
  if (imageUrl.startsWith('/api/images/')) {
    const filename = imageUrl.slice('/api/images/'.length);
    return (
      resolveSafeFilePath(GRADCAM_DIR, filename) ??
      resolveSafeFilePath(UPLOADS_DIR, filename)
    );
  }
  if (imageUrl.startsWith('/src/assets/images/')) {
    const filename = imageUrl.slice('/src/assets/images/'.length);
    const assetsBase = path.resolve(process.cwd(), 'src/assets/images');
    const candidate = resolveSafeFilePath(assetsBase, filename);
    if (candidate && fs.existsSync(candidate)) return candidate;
  }
  return null;
}

function existingPath(candidate: string | null): string | null {
  if (!candidate) return null;
  try {
    return fs.existsSync(candidate) ? candidate : null;
  } catch {
    return null;
  }
}

export function generateInspectionPdfBuffer(record: InspectionRecord): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 48 });
    const chunks: Buffer[] = [];

    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const isFresh = record.freshness === 'Fresh';
    const brandGreen = '#166534';
    const statusColor = isFresh ? '#15803D' : '#DC2626';
    const muted = '#526058';

    // Header band
    doc.rect(0, 0, doc.page.width, 84).fill(brandGreen);
    doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(20).text('FreshVision AI', 48, 26);
    doc.font('Helvetica').fontSize(10).fillColor('#D1FAE5').text('Produce Freshness Inspection Report', 48, 51);
    doc.font('Helvetica-Bold').fontSize(10).fillColor('#FFFFFF').text(record.id, doc.page.width - 148, 30, {
      width: 100,
      align: 'right',
    });
    doc
      .font('Helvetica')
      .fontSize(9)
      .fillColor('#D1FAE5')
      .text(new Date(record.created_at).toLocaleString(), doc.page.width - 218, 47, {
        width: 170,
        align: 'right',
      });

    // Summary Card
    let y = 110;
    doc.roundedRect(48, y, doc.page.width - 96, 86, 8).fillAndStroke('#F8FAF7', '#E2E8E0');

    doc.fillColor(muted).font('Helvetica').fontSize(9).text('PRODUCE IDENTIFIED', 66, y + 18);
    doc.fillColor('#1F2937').font('Helvetica-Bold').fontSize(18).text(record.produce_name, 66, y + 34);
    doc.fillColor(muted).font('Helvetica').fontSize(10).text(`${record.produce_type}  ·  ${record.category}  ·  Source: ${record.source}`, 66, y + 58);

    doc.fillColor(muted).font('Helvetica').fontSize(9).text('CLASSIFICATION', 330, y + 18);
    doc.fillColor(statusColor).font('Helvetica-Bold').fontSize(18).text(record.freshness.toUpperCase(), 330, y + 34);
    doc.fillColor('#1F2937').font('Helvetica-Bold').fontSize(10).text(`Confidence: ${record.confidence.toFixed(1)}%`, 330, y + 58);

    // Side-by-side images
    y += 108;
    doc.fillColor('#1F2937').font('Helvetica-Bold').fontSize(12).text('Visual Evidence & Grad-CAM Attention Map', 48, y);
    y += 22;

    const origPath = existingPath(resolveRecordImagePath(record.original_image));
    const gradPath = existingPath(resolveRecordImagePath(record.gradcam_image)) ?? origPath;

    const boxW = 240;
    const boxH = 190;

    doc.roundedRect(48, y, boxW, boxH, 6).stroke('#E2E8E0');
    doc.roundedRect(307, y, boxW, boxH, 6).stroke('#E2E8E0');

    if (origPath) {
      try {
        doc.image(origPath, 54, y + 6, { fit: [boxW - 12, boxH - 12], align: 'center', valign: 'center' });
      } catch {
        doc.fillColor(muted).fontSize(9).text('Image preview unavailable', 60, y + 88);
      }
    }
    if (gradPath) {
      try {
        doc.image(gradPath, 313, y + 6, { fit: [boxW - 12, boxH - 12], align: 'center', valign: 'center' });
      } catch {
        doc.fillColor(muted).fontSize(9).text('Heatmap preview unavailable', 320, y + 88);
      }
    }

    y += boxH + 8;
    doc.fillColor(muted).font('Helvetica').fontSize(9).text('Original Submitted Image', 48, y, { width: boxW, align: 'center' });
    doc.text('Grad-CAM Activation Overlay', 307, y, { width: boxW, align: 'center' });

    // Explanation & Visual cues
    y += 30;
    doc.fillColor('#1F2937').font('Helvetica-Bold').fontSize(12).text('Model Explanation', 48, y);
    y += 18;
    doc.fillColor('#374151').font('Helvetica').fontSize(10).text(record.explanation, 48, y, {
      width: doc.page.width - 96,
      lineGap: 4,
    });

    y = doc.y + 18;
    doc.fillColor('#1F2937').font('Helvetica-Bold').fontSize(12).text('Key Visual Observations', 48, y);
    y += 18;
    for (const cue of record.visual_cues) {
      doc.fillColor('#374151').font('Helvetica').fontSize(10).text(`•  ${cue}`, 56, y, {
        width: doc.page.width - 112,
        lineGap: 3,
      });
      y = doc.y + 4;
    }

    if (record.regions.length > 0) {
      y += 12;
      doc.fillColor('#1F2937').font('Helvetica-Bold').fontSize(12).text('Highlighted Regions of Interest', 48, y);
      y += 18;
      for (const region of record.regions) {
        doc
          .fillColor('#374151')
          .font('Helvetica')
          .fontSize(9.5)
          .text(
            `•  ${region.label}  (weight ${Math.round(region.intensity * 100)}%, pos ${Math.round(region.x * 100)}%, ${Math.round(region.y * 100)}%)`,
            56,
            y,
            { width: doc.page.width - 112 },
          );
        y = doc.y + 4;
      }
    }

    y += 16;
    doc.roundedRect(48, y, doc.page.width - 96, 62, 6).fillAndStroke('#F8FAF7', '#E2E8E0');
    doc.fillColor(muted).font('Helvetica-Bold').fontSize(8.5).text('ESTIMATED SHELF LIFE', 64, y + 14);
    doc.fillColor('#1F2937').font('Helvetica').fontSize(10).text(record.shelf_life_estimate, 64, y + 29, { width: 205 });

    doc.fillColor(muted).font('Helvetica-Bold').fontSize(8.5).text('STORAGE & HANDLING', 290, y + 14);
    doc.fillColor('#1F2937').font('Helvetica').fontSize(10).text(record.storage_recommendation, 290, y + 29, { width: 240 });

    if (record.nutrition) {
      const nut = record.nutrition;
      doc.addPage();
      doc.rect(0, 0, doc.page.width, 64).fill(brandGreen);
      doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(16).text('Nutritional Profile & Micronutrients', 48, 24);
      doc.font('Helvetica').fontSize(10).fillColor('#D1FAE5').text(`${record.produce_name}  ·  ${nut.serving_label}`, 48, 44);

      let ny = 90;
      doc.fillColor('#1F2937').font('Helvetica-Bold').fontSize(12).text('Macronutrient Summary', 48, ny);
      ny += 18;
      doc.font('Helvetica').fontSize(10).fillColor('#374151');
      doc.text(
        `Calories: ${nut.calories_kcal} kcal    |    Protein: ${nut.protein_g} g    |    Carbs: ${nut.carbs_g} g    |    Fiber: ${nut.fiber_g} g    |    Sugar: ${nut.sugar_g} g    |    Fat: ${nut.fat_g} g`,
        48,
        ny,
      );
      ny += 18;
      doc.text(`Water Content: ${nut.water_pct}%    |    Glycemic Index: ${nut.glycemic_index}`, 48, ny);

      ny += 28;
      doc.fillColor('#1F2937').font('Helvetica-Bold').fontSize(12).text('Vitamins (% Daily Value)', 48, ny);
      ny += 16;
      doc.font('Helvetica').fontSize(10).fillColor('#374151');
      for (const v of nut.vitamins) {
        doc.text(`•  ${v.name}: ${v.amount} ${v.unit} (${v.daily_value_pct}% DV)`, 56, ny);
        ny += 15;
      }

      ny += 14;
      doc.fillColor('#1F2937').font('Helvetica-Bold').fontSize(12).text('Minerals (% Daily Value)', 48, ny);
      ny += 16;
      doc.font('Helvetica').fontSize(10).fillColor('#374151');
      for (const m of nut.minerals) {
        doc.text(`•  ${m.name}: ${m.amount} ${m.unit} (${m.daily_value_pct}% DV)`, 56, ny);
        ny += 15;
      }

      ny += 18;
      doc.fillColor(muted).font('Helvetica').fontSize(9.5).text(nut.nutrient_status_note, 48, ny, {
        width: doc.page.width - 96,
        lineGap: 3,
      });
    }

    // Footer
    doc
      .fillColor('#6B7280')
      .font('Helvetica')
      .fontSize(8.5)
      .text(
        `Generated by FreshVision AI on ${new Date().toUTCString()}  ·  Inspection ID: ${record.id}`,
        48,
        doc.page.height - 54,
        { align: 'center', width: doc.page.width - 96 },
      );

    doc.end();
  });
}
