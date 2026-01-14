import { Document, Packer, Paragraph, TextRun, HeadingLevel, Table, TableRow, TableCell, ImageRun, ExternalHyperlink } from "docx";
import PptxGenJS from "pptxgenjs";

// Types
interface DocContent {
  title: string;
  // For DOCX
  sections?: {
    heading: string;
    content: string;
    bullets?: string[];
  }[];
  // For PPTX
  subtitle?: string;
  slides?: {
    title: string;
    bullets?: string[];
    content?: string;
    imageKeyword?: string;
  }[];
}

// Helper to fetch image as ArrayBuffer for DOCX
async function fetchImageBuffer(url: string): Promise<ArrayBuffer | null> {
    try {
        const response = await fetch(url);
        if (!response.ok) return null;
        return await response.arrayBuffer();
    } catch (e) {
        return null;
    }
}

export const generateDocx = async (data: DocContent, webImages?: string[]) => {
  const children: any[] = [
    new Paragraph({
      text: data.title,
      heading: HeadingLevel.TITLE,
      spacing: { after: 400 },
    }),
  ];

  // If web images exist, try to add the first one as a cover image
  if (webImages && webImages.length > 0) {
      // NOTE: Client-side fetching of external images often fails due to CORS. 
      // This is a best-effort attempt.
      const imgBuffer = await fetchImageBuffer(webImages[0]);
      if (imgBuffer) {
          children.push(new Paragraph({
              children: [
                  new ImageRun({
                      data: imgBuffer,
                      transformation: { width: 500, height: 300 },
                  }),
              ],
              spacing: { after: 400 },
          }));
      }
  }

  if (data.sections) {
      data.sections.forEach(section => {
          children.push(
              new Paragraph({
                  text: section.heading,
                  heading: HeadingLevel.HEADING_1,
                  spacing: { before: 200, after: 100 },
              }),
              new Paragraph({
                  children: [new TextRun({ text: section.content, size: 24 })], // 12pt font
                  spacing: { after: 200 },
              })
          );
          if (section.bullets) {
              section.bullets.forEach(b => {
                  children.push(new Paragraph({
                      text: b,
                      bullet: { level: 0 },
                  }));
              });
          }
      });
  }

  const doc = new Document({
    sections: [{ properties: {}, children }],
  });

  const blob = await Packer.toBlob(doc);
  return blob;
};

export const generatePptx = (data: DocContent, webImages?: string[], language: 'en' | 'ar' = 'en') => {
  const pptx = new PptxGenJS();
  const isRTL = language === 'ar';
  
  pptx.layout = 'LAYOUT_16x9';
  pptx.rtlMode = isRTL;

  // 1. Title Slide
  const slide1 = pptx.addSlide();
  slide1.background = { color: 'F1F5F9' }; // Light slate bg
  // Decorative bar
  slide1.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: '100%', h: 0.2, fill: { color: '2563EB' } });
  
  slide1.addText(data.title, { 
      x: 0.5, y: 2, w: '90%', h: 1, 
      fontSize: 44, align: 'center', color: '1E293B', bold: true, fontFace: isRTL ? 'Cairo' : 'Arial'
  });
  if (data.subtitle) {
      slide1.addText(data.subtitle, { x: 0.5, y: 3.2, w: '90%', fontSize: 24, align: 'center', color: '64748B' });
  }

  // 2. Content Slides
  if (data.slides) {
      data.slides.forEach((s, index) => {
          const slide = pptx.addSlide();
          slide.background = { color: 'FFFFFF' };
          
          // Header Bar
          slide.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: '100%', h: 1.2, fill: { color: '1E293B' } });
          slide.addText(s.title, { 
              x: 0.5, y: 0.1, w: '90%', h: 1, 
              fontSize: 28, color: 'FFFFFF', bold: true, align: isRTL ? 'right' : 'left', fontFace: isRTL ? 'Cairo' : 'Arial'
          });

          // Content Box
          let yPos = 1.5;
          
          // If we have web images, try to distribute them across slides
          // Logic: If there is a web image available for this index, use it.
          const imgUrl = webImages && webImages[index % webImages.length];
          
          if (imgUrl) {
              // Layout with Image
              slide.addImage({ path: imgUrl, x: isRTL ? 0.5 : 6.5, y: 1.5, w: 3.5, h: 3.5 });
              
              // Text takes remaining space
              const textX = isRTL ? 4.2 : 0.5;
              const textW = 5.5;
              
              if (s.bullets) {
                  s.bullets.forEach(b => {
                      slide.addText(b, { x: textX, y: yPos, w: textW, h: 0.5, fontSize: 18, bullet: true, color: '334155', rtlMode: isRTL });
                      yPos += 0.6;
                  });
              } else if (s.content) {
                  slide.addText(s.content, { x: textX, y: yPos, w: textW, fontSize: 16, color: '334155', rtlMode: isRTL });
              }

          } else {
              // Layout without Image (Full Width)
              if (s.bullets) {
                  s.bullets.forEach(b => {
                      slide.addText(b, { x: 0.5, y: yPos, w: '90%', h: 0.5, fontSize: 18, bullet: true, color: '334155', rtlMode: isRTL });
                      yPos += 0.6;
                  });
              } else if (s.content) {
                   slide.addText(s.content, { x: 0.5, y: yPos, w: '90%', fontSize: 18, color: '334155', rtlMode: isRTL });
              }
          }
          
          // Footer
          slide.addText(`${index + 1}`, { x: '95%', y: '95%', fontSize: 10, color: '94A3B8' });
      });
  }

  return pptx;
};
