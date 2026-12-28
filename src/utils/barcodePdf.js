import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { File, Paths } from 'expo-file-system';

const mmToPt = (mm) => Math.round(mm * 2.83465);

const escapeHtml = (str = '') =>
    String(str)
        .replace(/&/g, '&')
        .replace(/</g, '<')
        .replace(/>/g, '>')
        .replace(/"/g, '"');

const isValidPrice = (price) =>
    price !== '' && price !== null && price !== undefined;

const formatPrice = (price) => {
    if (!isValidPrice(price)) return '';
    const num = Number(price);
    if (!Number.isNaN(num)) {
        return `${num} ج.م`;
    }
    return String(price).trim();
};

// لو الكود رقم من 1 إلى 9 يضيف 0 قبله (01..09)، ولو 10 فأعلى يتركه كما هو
const formatBarcodeValue = (rawCode) => {
    const digitsOnly = String(rawCode ?? '').replace(/[^0-9]/g, '');
    if (!digitsOnly) return '';

    const numValue = Number(digitsOnly);
    if (!Number.isFinite(numValue) || numValue < 1) {
        return '';
    }

    if (numValue >= 1 && numValue <= 9) {
        return `0${numValue}`;
    }

    return String(numValue);
};

export const expandItemsForPrint = (list = [], defaultStoreName = '') => {
    const labels = [];

    list.forEach((item, itemIdx) => {
        const rawQty = item?.qty ?? 1;
        const parsedQty = parseInt(rawQty, 10);
        const count = Number.isFinite(parsedQty) && parsedQty > 0 ? parsedQty : 1;

        const rawPrice = item?.selling;
        const store = defaultStoreName ?? '';

        const rawCode = String(item?.code || '').trim();

        const resolvedCode = rawCode || String(itemIdx + 1);

        for (let i = 0; i < count; i++) {
            labels.push({
                storeName: String(store).trim(),
                code: resolvedCode,
                name: String(item?.name || '').trim(),
                price: rawPrice,
            });
        }
    });

    return labels;
};

const CODE128B_PATTERNS = [
    '212222', '222122', '222221', '121223', '121322', '131222', '122213', '122312', '132212', '221213',
    '221312', '231212', '112232', '122132', '122231', '113222', '123122', '123221', '223211', '221132',
    '221231', '213212', '223112', '312131', '311222', '321122', '321221', '312212', '322112', '322211',
    '212123', '212321', '232121', '111323', '131123', '131321', '112313', '132113', '132311', '211313',
    '231113', '231311', '112133', '112331', '132131', '113123', '113321', '133121', '313121', '211331',
    '231131', '213113', '213311', '213131', '311123', '311321', '331121', '312113', '312311', '332111',
    '314111', '221411', '431111', '111224', '111422', '121124', '121421', '141122', '141221', '112214',
    '112412', '122114', '122411', '142112', '142211', '241211', '221114', '413111', '241112', '134111',
    '111242', '121142', '121241', '114212', '124112', '124211', '411212', '421112', '421211', '212141',
    '214121', '412121', '111143', '111341', '131141', '114113', '114311', '411113', '411311', '113141',
    '114131', '311141', '411131', '211412', '211214', '211232', '2331112'
];

const START_B = 104;
const STOP_PATTERN = '2331112';

const buildNumericBarcodeHtml = (rawCode) => {
    const code = formatBarcodeValue(rawCode);
    if (!code) return '';

    const values = [];

    for (let i = 0; i < code.length; i++) {
        values.push(code.charCodeAt(i) - 32);
    }

    let checksum = START_B;
    const patterns = [CODE128B_PATTERNS[START_B]];

    values.forEach((val, idx) => {
        checksum += val * (idx + 1);
        patterns.push(CODE128B_PATTERNS[val]);
    });

    patterns.push(CODE128B_PATTERNS[checksum % 103]);
    patterns.push(STOP_PATTERN);

    const modulePx = 1.3;
    const quietZonePx = Math.round(modulePx * 6);

    const bars = patterns
        .map((pattern) =>
            pattern
                .split('')
                .map((w, idx) => {
                    const widthPx = Number(w) * modulePx;
                    const color = idx % 2 === 0 ? '#000000' : '#ffffff';
                    return `<span style="display:inline-block;width:${widthPx}px;height:28px;background:${color};"></span>`;
                })
                .join('')
        )
        .join('');

    return `
        <div style="display:inline-flex;align-items:center;justify-content:center;background:#ffffff;padding:1px ${quietZonePx}px;max-width:100%;">
            <div style="display:inline-flex;align-items:stretch;line-height:0;font-size:0;">
                ${bars}
            </div>
        </div>
    `;
};

export const buildBarcodeLabelsHtml = (
    labels = [],
    { widthMm = 50, heightMm = 30, storeName = '' } = {}
) => {
    const labelCards = labels
        .map((item, index) => {
            const barcodeHtml = buildNumericBarcodeHtml(item.code);
            const isLast = index === labels.length - 1;

            return `
                <div class="label-card ${isLast ? 'last-card' : ''}">
                    <div class="store-name">${storeName}</div>

                    <div class="code-text">## ${escapeHtml(item.code)} ##</div>

                    <div class="barcode-side">${barcodeHtml}</div>

                    <div class="price-text">${escapeHtml(formatPrice(item.price))}</div>

                    <div class="product-name">${escapeHtml(item.name || 'منتج')}</div>
                </div>
            `;
        })
        .join('');

    return `
        <!DOCTYPE html>
        <html lang="ar" dir="rtl">
        <head>
            <meta charset="UTF-8" />
            <style>
                @page {
                    size: ${widthMm}mm ${heightMm}mm;
                    margin: 0;
                }
                * {
                    box-sizing: border-box;
                }
                html, body {
                    width: ${widthMm}mm;
                    height: ${heightMm}mm;
                    margin: 0;
                    padding: 0;
                    background: #ffffff;
                    font-family: Arial, sans-serif;
                }
                .label-card {
                    width: ${widthMm}mm;
                    height: ${heightMm}mm;
                    padding: 1.2mm 1.8mm;
                    display: flex;
                    flex-direction: column;
                    justify-content: space-around;
                    align-items: center;
                    page-break-after: always;
                    break-after: page;
                    text-align: center;
                    overflow: hidden;
                    background: #ffffff;
                    padding-left: 4mm;
                    margin-bottom: 1mm;
                }
                .label-card.last-card {
                    page-break-after: auto;
                    break-after: auto;
                }
                .store-name {
                    font-size: 8.5pt;
                    font-weight: bold;
                    line-height: 1.1;
                    width: 100%;
                    white-space: nowrap;
                    overflow: hidden;
                    text-overflow: ellipsis;
                    flex-shrink: 0;
                }
                .barcode-side {
                    width: 100%;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    overflow: hidden;
                    flex-shrink: 0;
                }
                .code-text {
                    font-size: 7pt;
                    font-weight: bold;
                    font-family: monospace;
                    line-height: 1.05;
                    flex-shrink: 0;

                }
                .price-text {
                    width: 100%;
                    font-size: 8pt;
                    font-weight: bold;
                    line-height: 1.1;
                    border-top: 0.5pt solid #000000;
                    border-bottom: 0.5pt solid #000000;
                    padding: 1px 0;
                    flex-shrink: 0;
                }
                .product-name {
                    font-size: 7pt;
                    font-weight: bold;
                    line-height: 1.1;
                    max-height: 2.2em;
                    overflow: hidden;
                    width: 100%;
                    flex-shrink: 0;
                }
            </style>
        </head>
        <body>
            ${labelCards}
        </body>
        </html>
    `;
};

export const generateAndShareBarcodePdf = async (items = [], config = {}) => {
    const { widthMm = 50, heightMm = 30, storeName = '' } = config;
    const labels = expandItemsForPrint(items, storeName);


    const html = buildBarcodeLabelsHtml(labels, { widthMm, heightMm, storeName });

    const { base64 } = await Print.printToFileAsync({
        html,
        width: mmToPt(widthMm),
        height: mmToPt(heightMm),
        base64: true,
    });

    if (!base64) {
        return;
    }

    const targetFile = new File(Paths.cache, `barcode_labels_${Date.now()}.pdf`);
    targetFile.create({ intermediates: true, overwrite: true });
    targetFile.write(base64, { encoding: 'base64' });

    const canShare = await Sharing.isAvailableAsync();
    if (!canShare) {
        return;
    }

    await Sharing.shareAsync(targetFile.uri, {
        mimeType: 'application/pdf',
        dialogTitle: 'مشاركة ملف الباركود للطباعة',
        UTI: 'com.adobe.pdf',
    });

    return { uri: targetFile.uri, count: labels.length };
};