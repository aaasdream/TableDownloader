/**
 * --- 全新功能 ---
 * 將指定的 HTML table 元素清理並打包成一個獨立的、最小化的 HTML 檔案進行下載。
 * @param {HTMLTableElement} tableElement - 要處理的 HTML 表格元素。
 */
function downloadTableAsHtml(tableElement) {
    // 1. 深度複製原始表格，這樣我們的操作不會影響到當前頁面
    const clonedTable = tableElement.cloneNode(true);

    // 2. 移除所有不必要的屬性，只保留結構和連結
    const elements = clonedTable.querySelectorAll('*');
    const allowedAttributes = ['href', 'src', 'colspan', 'rowspan', 'alt', 'title'];
    
    elements.forEach(el => {
        // 將屬性轉為陣列來安全地操作
        const attrs = Array.from(el.attributes);
        attrs.forEach(attr => {
            if (!allowedAttributes.includes(attr.name.toLowerCase())) {
                el.removeAttribute(attr.name);
            }
        });
    });

    // 3. 建立一個包含基本樣式的 HTML 樣板
    const htmlTemplate = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Exported Table</title>
    <style>
        body { font-family: sans-serif; margin: 20px; }
        table { border-collapse: collapse; width: 100%; }
        th, td { border: 1px solid #cccccc; padding: 8px; text-align: left; }
        th { background-color: #f2f2f2; }
        tr:nth-child(even) { background-color: #f9f9f9; }
    </style>
</head>
<body>
    ${clonedTable.outerHTML}
</body>
</html>`;

    // 4. 建立檔案並觸發下載
    const blob = new Blob([htmlTemplate], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'table.html';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}


/**
 * --- 保留功能 ---
 * 將指定的 HTML table 元素轉換為 Markdown 格式並觸發下載。
 * @param {HTMLTableElement} tableElement - 要轉換的 HTML 表格元素。
 */
function downloadTableAsMarkdown(tableElement) {
    // (此處的 Markdown 轉換邏輯與上一版優化後的程式碼完全相同)
    const rows = Array.from(tableElement.querySelectorAll('tr'));
    if (rows.length === 0) return;
    let colCount = 0;
    rows.forEach(row => {
        let currentCols = 0;
        Array.from(row.querySelectorAll('th, td')).forEach(cell => {
            currentCols += parseInt(cell.getAttribute('colspan')) || 1;
        });
        colCount = Math.max(colCount, currentCols);
    });
    if (colCount === 0) return;
    const matrix = Array(rows.length).fill(null).map(() => Array(colCount).fill(null));
    rows.forEach((row, rowIndex) => {
        const cells = Array.from(row.querySelectorAll('th, td'));
        let colIndex = 0;
        cells.forEach(cell => {
            while (matrix[rowIndex][colIndex] !== null) {
                colIndex++;
            }
            const colspan = parseInt(cell.getAttribute('colspan')) || 1;
            const rowspan = parseInt(cell.getAttribute('rowspan')) || 1;
            const cellText = cell.textContent.trim().replace(/\s+/g, ' ').replace(/\|/g, '\\|');
            for (let i = 0; i < rowspan; i++) {
                for (let j = 0; j < colspan; j++) {
                    if (rowIndex + i < rows.length && colIndex + j < colCount) {
                        matrix[rowIndex + i][colIndex + j] = (i === 0 && j === 0) ? cellText : '';
                    }
                }
            }
            colIndex += colspan;
        });
    });
    let markdown = '';
    const hasHeader = tableElement.querySelector('thead') || (rows[0] && rows[0].querySelector('th'));
    matrix.forEach((row, rowIndex) => {
        const cleanRow = row.map(cell => (cell === null ? '' : cell));
        markdown += '| ' + cleanRow.join(' | ') + ' |\n';
        if (rowIndex === 0 && hasHeader) {
            markdown += '|' + Array(colCount).fill('---').join('|') + '|\n';
        }
    });
    const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'table.md';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

/**
 * --- 升級 ---
 * 在所有尚未處理的表格上方添加一個包含兩個下載按鈕的容器。
 */
function addDownloadButtonsToTables() {
    const tables = document.querySelectorAll('table:not([data-downloader-processed])');
    tables.forEach(table => {
        table.setAttribute('data-downloader-processed', 'true');

        const container = document.createElement('div');
        container.className = 'downloader-container';

        // 建立 HTML 下載按鈕
        const htmlButton = document.createElement('button');
        htmlButton.textContent = '⬇️ HTML';
        htmlButton.className = 'downloader-button';
        htmlButton.title = '下載為乾淨的 HTML 檔案 (保留結構)';
        htmlButton.addEventListener('click', (e) => {
            e.stopPropagation();
            downloadTableAsHtml(table);
        });

        // 建立 Markdown 下載按鈕
        const mdButton = document.createElement('button');
        mdButton.textContent = '⬇️ MD';
        mdButton.className = 'downloader-button';
        mdButton.title = '下載為 Markdown 檔案 (結構會扁平化)';
        mdButton.addEventListener('click', (e) => {
            e.stopPropagation();
            downloadTableAsMarkdown(table);
        });

        container.appendChild(htmlButton);
        container.appendChild(mdButton);
        
        // 將容器插入到表格之前
        table.parentNode.insertBefore(container, table);
    });
}

// ---- 主執行邏輯 (與前一版相同) ----
addDownloadButtonsToTables();
const observer = new MutationObserver(() => addDownloadButtonsToTables());
observer.observe(document.body, { childList: true, subtree: true });