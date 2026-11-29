// ============================================================
// TNP OfferTrust on Campus — QR Code Generation Utility
// ============================================================

import QRCode from 'qrcode';

/**
 * Generate a QR code as a data URL (PNG base64) for an offer code.
 * The QR encodes a verification URL: `/verify/{offerCode}`
 *
 * @param offerCode - The offer code (e.g., "TNP-OT-2026-0001")
 * @returns A `data:image/png;base64,...` string
 */
export async function generateQRCodeDataURL(offerCode: string): Promise<string> {
  const verificationURL = `/verify/${offerCode}`;
  try {
    const dataURL = await QRCode.toDataURL(verificationURL, {
      errorCorrectionLevel: 'H',
      type: 'image/png',
      width: 256,
      margin: 2,
      color: {
        dark: '#1a1a2e',
        light: '#ffffff',
      },
    });
    return dataURL;
  } catch (err) {
    console.error('QR code generation failed:', err);
    // Return a placeholder data URL on failure
    return `data:text/plain;base64,${Buffer.from(verificationURL).toString('base64')}`;
  }
}

/**
 * Generate a QR code as an SVG string for an offer code.
 *
 * @param offerCode - The offer code
 * @returns SVG markup string
 */
export async function generateQRCodeSVG(offerCode: string): Promise<string> {
  const verificationURL = `/verify/${offerCode}`;
  try {
    return await QRCode.toString(verificationURL, {
      type: 'svg',
      errorCorrectionLevel: 'H',
      width: 256,
      margin: 2,
    });
  } catch (err) {
    console.error('QR SVG generation failed:', err);
    return `<svg xmlns="http://www.w3.org/2000/svg"><text>Error</text></svg>`;
  }
}
