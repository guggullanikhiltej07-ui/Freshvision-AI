import { jsPDF } from 'jspdf';
import type { InspectionRecord } from '../../shared/types.ts';
import { formatConfidence, formatInspectionDateTime } from './inspection.ts';

async function loadImageAsDataUrl(url: string): Promise<string | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        const maxDim = 640;
        const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
        canvas.width = Math.max(1, Math.round((img.naturalWidth || 400) * scale));
        canvas.height = Math.max(1, Math.round((img.naturalHeight || 400) * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) return resolve(null);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.88));
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

export async function exportInspectionPdfClient(
  record: InspectionRecord,
  gradcamCanvasDataUrl?: string | null,
): Promise<void> {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();
  const isFresh = record.freshness === 'Fresh';

  // Brand Header
  doc.setFillColor(22, 101, 52);
  doc.rect(0, 0, pageW, 30, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(19);
  doc.text('FreshVision AI', 16, 14);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text('Food Freshness Inspection Report', 16, 22);
  doc.setFont('helvetica', 'bold');
  doc.text(record.id, pageW - 16, 14, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(formatInspectionDateTime(record.created_at), pageW - 16, 22, { align: 'right' });

  // Summary Block
  doc.setFillColor(248, 250, 247);
  doc.setDrawColor(226, 232, 224);
  doc.roundedRect(16, 38, pageW - 32, 28, 3, 3, 'FD');

  doc.setTextColor(82, 96, 88);
  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.text('IDENTIFIED PRODUCE', 22, 46);
  doc.text('FRESHNESS STATUS', 112, 46);

  doc.setTextColor(31, 41, 55);
  doc.setFontSize(15);
  doc.text(record.produce_name, 22, 55);

  doc.setTextColor(isFresh ? 21 : 220, isFresh ? 128 : 38, isFresh ? 61 : 38);
  doc.text(`${record.freshness.toUpperCase()}  (${formatConfidence(record.confidence)})`, 112, 55);

  doc.setTextColor(82, 96, 88);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(`${record.produce_type} · ${record.category} · Source: ${record.source}`, 22, 62);

  // Side-by-side images
  doc.setTextColor(31, 41, 55);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('Visual Evidence & Grad-CAM Explanation', 16, 77);

  const origData = await loadImageAsDataUrl(record.original_image);
  const heatData = gradcamCanvasDataUrl || (await loadImageAsDataUrl(record.gradcam_image)) || origData;

  const imgW = 84;
  const imgH = 72;
  doc.setDrawColor(226, 232, 224);
  doc.roundedRect(16, 82, imgW, imgH, 2, 2, 'S');
  doc.roundedRect(110, 82, imgW, imgH, 2, 2, 'S');

  if (origData) {
    doc.addImage(origData, 'JPEG', 18, 84, imgW - 4, imgH - 4, undefined, 'FAST');
  }
  if (heatData) {
    doc.addImage(
      heatData,
      heatData.startsWith('data:image/png') ? 'PNG' : 'JPEG',
      112,
      84,
      imgW - 4,
      imgH - 4,
      undefined,
      'FAST',
    );
  }

  doc.setTextColor(82, 96, 88);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text('Original Image', 16 + imgW / 2, 160, { align: 'center' });
  doc.text('Grad-CAM Activation Overlay', 110 + imgW / 2, 160, { align: 'center' });

  // Explanation
  let y = 172;
  doc.setTextColor(31, 41, 55);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('AI Reasoning Summary', 16, y);
  y += 6;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(55, 65, 81);
  const expLines = doc.splitTextToSize(record.explanation, pageW - 32);
  doc.text(expLines, 16, y);
  y += expLines.length * 5 + 6;

  doc.setTextColor(31, 41, 55);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('Observed Surface Cues', 16, y);
  y += 6;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(55, 65, 81);
  for (const cue of record.visual_cues) {
    const lines = doc.splitTextToSize(`• ${cue}`, pageW - 36);
    doc.text(lines, 18, y);
    y += lines.length * 4.8 + 1.5;
  }

  y += 6;
  doc.setFillColor(248, 250, 247);
  doc.setDrawColor(226, 232, 224);
  doc.roundedRect(16, y, pageW - 32, 24, 3, 3, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(82, 96, 88);
  doc.text('ESTIMATED SHELF LIFE', 22, y + 7);
  doc.text('STORAGE RECOMMENDATION', 108, y + 7);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(31, 41, 55);
  doc.text(doc.splitTextToSize(record.shelf_life_estimate, 78), 22, y + 13);
  doc.text(doc.splitTextToSize(record.storage_recommendation, 80), 108, y + 13);

  // Optional Nutrition Analysis Page
  if (record.nutrition) {
    const nut = record.nutrition;
    doc.addPage();
    doc.setFillColor(22, 101, 52);
    doc.rect(0, 0, pageW, 24, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.text('Nutritional Profile & Micronutrient Analysis', 16, 15);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.text(record.id, pageW - 16, 15, { align: 'right' });

    let ny = 36;
    doc.setTextColor(31, 41, 55);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.text(`${record.produce_name} — ${nut.serving_label}`, 16, ny);
    ny += 8;

    const kpis = [
      { label: 'Calories', val: `${nut.calories_kcal} kcal` },
      { label: 'Protein', val: `${nut.protein_g} g` },
      { label: 'Carbs', val: `${nut.carbs_g} g` },
      { label: 'Fiber', val: `${nut.fiber_g} g` },
      { label: 'Sugar', val: `${nut.sugar_g} g` },
      { label: 'Fat', val: `${nut.fat_g} g` },
    ];
    const colW = (pageW - 32 - 10) / 3;
    kpis.forEach((k, idx) => {
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      const bx = 16 + col * (colW + 5);
      const by = ny + row * 20;
      doc.setFillColor(248, 250, 247);
      doc.setDrawColor(226, 232, 224);
      doc.roundedRect(bx, by, colW, 16, 2, 2, 'FD');
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(82, 96, 88);
      doc.text(k.label, bx + 4, by + 6);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.setTextColor(31, 41, 55);
      doc.text(k.val, bx + 4, by + 12.5);
    });

    ny += 48;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(82, 96, 88);
    doc.text(`Water Content: ${nut.water_pct}%   ·   Glycemic Index: ${nut.glycemic_index}`, 16, ny);
    ny += 12;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(31, 41, 55);
    doc.text('Vitamins (% Daily Value)', 16, ny);
    ny += 6;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    for (const v of nut.vitamins) {
      doc.setTextColor(31, 41, 55);
      doc.text(v.name, 18, ny);
      doc.setTextColor(22, 101, 52);
      doc.text(`${v.amount} ${v.unit}  (${v.daily_value_pct}% DV)`, pageW - 18, ny, { align: 'right' });
      ny += 6;
    }

    ny += 6;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(31, 41, 55);
    doc.text('Minerals (% Daily Value)', 16, ny);
    ny += 6;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    for (const m of nut.minerals) {
      doc.setTextColor(31, 41, 55);
      doc.text(m.name, 18, ny);
      doc.setTextColor(22, 101, 52);
      doc.text(`${m.amount} ${m.unit}  (${m.daily_value_pct}% DV)`, pageW - 18, ny, { align: 'right' });
      ny += 6;
    }

    ny += 8;
    doc.setFillColor(248, 250, 247);
    doc.setDrawColor(226, 232, 224);
    const noteLines = doc.splitTextToSize(nut.nutrient_status_note, pageW - 44);
    doc.roundedRect(16, ny, pageW - 32, Math.max(18, noteLines.length * 5 + 10), 2, 2, 'FD');
    doc.setTextColor(55, 65, 81);
    doc.setFontSize(9);
    doc.text(noteLines, 22, ny + 7);
  }

  doc.setFontSize(8);
  doc.setTextColor(107, 114, 128);
  doc.text(`FreshVision AI Quality & Nutrition Report · ${record.id} · Generated ${new Date().toLocaleDateString()}`, pageW / 2, 286, {
    align: 'center',
  });

  doc.save(`FreshVision_${record.id}.pdf`);
}
