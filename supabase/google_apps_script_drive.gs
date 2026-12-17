/**
 * GOOGLE APPS SCRIPT - PORTAL LIFTING PPA (FOTO + BERKAS PDF REKAPAN)
 * ===================================================================
 * Cara update di Google Apps Script Anda:
 * 1. Buka project Google Apps Script yang terhubung dengan GOOGLE_SCRIPT_URL saat ini.
 * 2. Paste seluruh isi script ini (ID Spreadsheet, Folder Drive, dan Sheet sudah terpasang).
 * 3. Klik Deploy -> Manage deployments -> klik ikon Pensil (Edit) -> Version: "New version" -> Deploy.
 *    (Dengan Edit deployment existing, URL /exec TIDAK berubah sehingga tidak perlu ganti URL di index.html!)
 */

// KONFIGURASI ID GOOGLE SPREADSHEET & DRIVE ANDA
const SPREADSHEET_ID = "1if76q2PfrLxIJCpn5LJ4Z_YOISjDBpUw0TAZ8VyAVd4";
const FOLDER_ID      = "15-wi1joEK07e307QlAdmUg3z9bC7ajHl";
const SHEET_NAME     = "FOTO_ORDERS";
const PDF_SHEET_NAME = "BERKAS_PDF";
const P2H_SHEET_NAME = "P2H_TOOLS";
const GAS_API_SECRET = "PPA_LIFTING_DRIVE_2026_SEC";
const REQUIRE_TOKEN  = true;

const SUBFOLDER_RENTAL   = "Rekapan Rental (PDF)";
const SUBFOLDER_BIGCRANE = "Rekapan Bigcrane (PDF)";
const SUBFOLDER_P2H      = "P2H Tools (PDF)";

function getTargetFolder_() {
  return DriveApp.getFolderById(FOLDER_ID);
}

function getOrCreateSubFolder_(parentFolder, name) {
  const iter = parentFolder.getFoldersByName(name);
  if (iter.hasNext()) return iter.next();
  return parentFolder.createFolder(name);
}

function getOrCreateSheet_(ss, sheetName, headers) {
  let sheet = ss.getSheetByName(sheetName);
  if (!sheet) {
    sheet = ss.insertSheet(sheetName);
    if (headers && headers.length > 0) {
      sheet.appendRow(headers);
    }
  }
  return sheet;
}

function jsonOutput_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

/**
 * GET: Ambil foto evidence berdasarkan ?no_wo=...
 *      1) Cek sheet FOTO_ORDERS di SPREADSHEET_ID (dari baris terbaru ke atas)
 *      2) Fallback cari file FOTO_<no_wo>.jpg di FOLDER_ID
 */
function doGet(e) {
  try {
    const noWo = (e && e.parameter && e.parameter.no_wo) ? String(e.parameter.no_wo).trim() : '';
    if (!noWo) {
      return jsonOutput_({ found: false, message: 'Parameter no_wo kosong' });
    }

    // 1. Cek di Spreadsheet FOTO_ORDERS terlebih dahulu
    try {
      const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
      const sheet = ss.getSheetByName(SHEET_NAME);
      if (sheet) {
        const values = sheet.getDataRange().getValues();
        for (let i = values.length - 1; i >= 1; i--) {
          const row = values[i];
          const rowWo = String(row[1] || '').trim();
          const rowUrl = String(row[3] || row[2] || '').trim();
          if (rowWo === noWo && rowUrl && rowUrl.indexOf('http') === 0) {
            const fidMatch = rowUrl.match(/\/d\/([a-zA-Z0-9_-]+)/) || rowUrl.match(/[?&]id=([a-zA-Z0-9_-]+)/);
            const fid = fidMatch ? fidMatch[1] : '';
            return jsonOutput_({
              found: true,
              no_wo: noWo,
              fileId: fid,
              url: rowUrl,
              downloadUrl: fid ? ('https://drive.google.com/uc?export=download&id=' + fid) : rowUrl
            });
          }
        }
      }
    } catch (_) {}

    // 2. Fallback: cari file langsung di FOLDER_ID
    const folder = getTargetFolder_();
    const targetFileName = 'FOTO_' + noWo + '.jpg';
    const files = folder.getFilesByName(targetFileName);
    if (files.hasNext()) {
      const file = files.next();
      return jsonOutput_({
        found: true,
        no_wo: noWo,
        fileId: file.getId(),
        url: 'https://lh3.googleusercontent.com/d/' + file.getId(),
        downloadUrl: 'https://drive.google.com/uc?export=download&id=' + file.getId()
      });
    }

    return jsonOutput_({ found: false, no_wo: noWo });
  } catch (err) {
    return jsonOutput_({ found: false, error: String(err) });
  }
}

/**
 * POST: Upload Foto Evidence (existing) ATAU Upload Berkas PDF (Rekapan Rental / Bigcrane)
 */
function doPost(e) {
  try {
    const raw = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    const data = JSON.parse(raw);

    if (REQUIRE_TOKEN && String(data.token || '') !== GAS_API_SECRET) {
      return jsonOutput_({ status: 'error', message: 'Unauthorized token' });
    }

    const base64Data = data.base64Data || '';
    const mimeType   = data.mimeType || 'image/jpeg';
    const fileName   = data.fileName || ('FILE_' + Date.now());
    const action     = String(data.action || '').toLowerCase();
    const category   = String(data.category || '').toLowerCase(); // 'rental' | 'bigcrane'
    const noWo       = String(data.no_wo || '').trim();

    if (!base64Data) {
      return jsonOutput_({ status: 'error', message: 'Data file kosong (base64Data tidak ditemukan)' });
    }

    const decoded = Utilities.base64Decode(base64Data);
    const rootFolder = getTargetFolder_();
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);

    // =========================================================================
    // MODE 1: UPLOAD BERKAS PDF (REKAPAN RENTAL / REKAPAN BIGCRANE)
    // Disimpan ke subfolder di dalam FOLDER_ID & dicatat di sheet BERKAS_PDF
    // =========================================================================
    if (action === 'upload_pdf' || mimeType === 'application/pdf') {
      const pdfName = /\.pdf$/i.test(fileName) ? fileName : (fileName + '.pdf');
      const pdfBlob = Utilities.newBlob(decoded, 'application/pdf', pdfName);
      const subFolderName = (category === 'p2h')
        ? SUBFOLDER_P2H
        : ((category === 'bigcrane') ? SUBFOLDER_BIGCRANE : SUBFOLDER_RENTAL);
      const targetFolder = getOrCreateSubFolder_(rootFolder, subFolderName);

      // Jika sudah ada file lama dengan nama sama di folder tujuan, pindahkan ke trash agar tidak duplikat
      const oldFiles = targetFolder.getFilesByName(pdfName);
      while (oldFiles.hasNext()) {
        try { oldFiles.next().setTrashed(true); } catch (_) {}
      }

      const file = targetFolder.createFile(pdfBlob);
      try { file.setName(pdfName); } catch (_) {}
      try {
        file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
      } catch (_) {}

      const viewUrl = 'https://drive.google.com/file/d/' + file.getId() + '/view';
      const downloadUrl = 'https://drive.google.com/uc?export=download&id=' + file.getId();

      // Catat / update log berkas PDF ke sheet sesuai kategori (BERKAS_PDF atau P2H_TOOLS)
      try {
        if (category === 'p2h') {
          const p2hSheet = getOrCreateSheet_(ss, P2H_SHEET_NAME, [
            'Timestamp', 'Kode P2H', 'Unit', 'Nama Rigger', 'Nama GL', 'Status Kelayakan', 'Nama File', 'File ID', 'Link PDF', 'Link Download'
          ]);
          p2hSheet.appendRow([
            new Date(),
            noWo || String(data.p2h_code || ''),
            String(data.unit_code || ''),
            String(data.nama_rigger || ''),
            String(data.nama_gl || ''),
            String(data.status_kelayakan || ''),
            file.getName(),
            file.getId(),
            viewUrl,
            downloadUrl
          ]);
        } else {
          const pdfSheet = getOrCreateSheet_(ss, PDF_SHEET_NAME, [
            'Timestamp', 'Kategori', 'No WO', 'Nama File', 'File ID', 'Link PDF', 'Link Download'
          ]);
          const rows = pdfSheet.getDataRange().getValues();
          let updatedRowIdx = -1;
          for (let i = 1; i < rows.length; i++) {
            if (String(rows[i][2] || '').trim() === noWo && String(rows[i][1] || '').trim() === (category || 'rental')) {
              updatedRowIdx = i + 1;
              break;
            }
          }
          const rowData = [new Date(), category || 'rental', noWo, file.getName(), file.getId(), viewUrl, downloadUrl];
          if (updatedRowIdx > 0) {
            pdfSheet.getRange(updatedRowIdx, 1, 1, rowData.length).setValues([rowData]);
          } else {
            pdfSheet.appendRow(rowData);
          }
        }
      } catch (_) {}

      return jsonOutput_({
        status: 'success',
        type: 'pdf',
        category: category,
        no_wo: noWo,
        fileId: file.getId(),
        fileName: file.getName(),
        url: viewUrl,
        downloadUrl: downloadUrl
      });
    }

    // =========================================================================
    // MODE 2: UPLOAD FOTO EVIDENCE ORDER (EXISTING)
    // Disimpan langsung ke FOLDER_ID & dicatat di sheet FOTO_ORDERS
    // =========================================================================
    const blob = Utilities.newBlob(decoded, mimeType, fileName);
    const fotoFile = rootFolder.createFile(blob);
    try {
      fotoFile.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    } catch (_) {}

    const fotoUrl = 'https://lh3.googleusercontent.com/d/' + fotoFile.getId();
    const fotoDownloadUrl = 'https://drive.google.com/uc?export=download&id=' + fotoFile.getId();

    try {
      const fotoSheet = getOrCreateSheet_(ss, SHEET_NAME, [
        'Timestamp', 'No WO', 'Nama File', 'URL Foto'
      ]);
      fotoSheet.appendRow([new Date(), noWo, fotoFile.getName(), fotoUrl]);
    } catch (_) {}

    return jsonOutput_({
      status: 'success',
      type: 'image',
      no_wo: noWo,
      fileId: fotoFile.getId(),
      fileName: fotoFile.getName(),
      url: fotoUrl,
      downloadUrl: fotoDownloadUrl
    });
  } catch (err) {
    return jsonOutput_({ status: 'error', message: String(err) });
  }
}
