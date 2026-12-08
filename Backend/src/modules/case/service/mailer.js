import { sendMail } from "../../../utils/mailer.util.js";
import { addressee, callout, esc, greeting, infoTable, note, openAppButton, p, renderEmail, statusText, strong } from "../../../utils/emailTemplate.util.js";

const formatRupiah = (amount) =>
    amount != null ? new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(amount) : "-";

const DECISION_LABELS = {
    Settlement: "Perdamaian",
    Granted: "Gugatan Dikabulkan",
    Rejected: "Gugatan Ditolak",
    Dismissed: "Gugur",
};

// Baris rincian hasil akhir perkara, dipakai email pelapor & terlapor saat pengaduan selesai.
const completionRows = ({ caseNumber, decision, settlementMethod, courtResult, lossAmount }) => [
    ["Nomor Register Perkara", caseNumber, { mono: true }],
    decision ? ["Hasil Putusan", DECISION_LABELS[decision] || decision] : null,
    settlementMethod ? ["Metode Penyelesaian", settlementMethod] : null,
    courtResult ? ["Hasil Sidang / Putusan", courtResult] : null,
    ["Jumlah Kerugian Tercatat", formatRupiah(lossAmount)],
];

// Konfirmasi ke pelapor: aduan terkirim
export const reporterSubmitted = async (email, reporterName) => {
    const htmlContent = renderEmail({
        title: "Aduan Berhasil Dikirim",
        eyebrow: "Pengaduan Diterima",
        heading: "Pengaduan Anda Berhasil Dikirim",
        bodyHtml: `
            ${greeting(reporterName)}
            ${p("Terima kasih. Permohonan pengaduan Anda sudah kami terima dan sedang menunggu pemeriksaan berkas oleh tim administrasi BPSK Provinsi Banten.")}
            ${callout({ tone: "info", label: "Langkah berikutnya", html: "Menunggu verifikasi berkas" })}
            ${p("Kami akan mengabari Anda melalui email ini begitu verifikasi selesai. Anda juga dapat memantau status pengaduan kapan saja dari akun Anda.", { last: true })}
            ${openAppButton("/dashboard", "Pantau Pengaduan")}
        `,
    });

    const textContent = `
        Aduan Berhasil Dikirim - BPSK Banten
        Halo ${reporterName || "Pelapor"},
        Terima kasih. Permohonan aduan Anda telah berhasil kami terima dan saat ini sedang menunggu proses verifikasi oleh tim administrasi BPSK Provinsi Banten.
        Kami akan mengirimkan pemberitahuan selanjutnya melalui email ini setelah proses verifikasi berkas selesai.
        Email ini dikirim secara otomatis oleh sistem BPSK Provinsi Banten.
    `.trim();

    return sendMail({
        to: email,
        subject: "Pemberitahuan: Aduan Berhasil Dikirim",
        html: htmlContent,
        text: textContent,
    });
};

// Notifikasi ke admin: ada aduan baru
export const AdminSubmitted = async (adminEmail, reporterName, complaintType, workAreaName) => {
    const htmlContent = renderEmail({
        title: "Aduan Baru Masuk",
        eyebrow: "Aduan Baru",
        heading: "Ada Pengaduan Baru yang Perlu Diverifikasi",
        admin: true,
        bodyHtml: `
            ${p("Halo Admin,")}
            ${p("Terdapat pengajuan pengaduan baru yang memerlukan pemeriksaan kelengkapan berkas:")}
            ${infoTable([
                ["Wilayah", workAreaName],
                ["Nama Pelapor", reporterName],
                ["Jenis Objek Aduan", complaintType],
            ])}
            ${p("Silakan masuk ke dashboard untuk memeriksa dokumen dan melakukan verifikasi.", { last: true })}
            ${openAppButton("/cases?status=Submitted", "Buka Daftar Pengaduan")}
        `,
    });

    const textContent = `
        Aduan Baru Masuk - BPSK Banten
        Halo Admin,
        Terdapat pengajuan aduan baru yang masuk:
        - Wilayah: ${workAreaName || "-"}
        - Nama Pelapor: ${reporterName || "-"}
        - Jenis Objek Aduan: ${complaintType || "-"}
        Silakan masuk ke Dashboard Admin untuk melakukan verifikasi berkas.
    `.trim();

    return sendMail({
        to: adminEmail,
        subject: `Pemberitahuan Admin: Aduan Baru Masuk [${workAreaName || 'BPSK Banten'}]`,
        html: htmlContent,
        text: textContent,
    });
};

// Hasil verifikasi ke pelapor (diterima / ditolak)
export const VerificationResult = async (email, { reporterName, status, caseNumber, rejectedReason, attachments = [] }) => {
    // Sesuaikan dengan status dari database ("Approved" atau "Accepted")
    const isAccepted = status === "Approved" || status === "Accepted";

    const htmlContent = renderEmail({
        title: "Hasil Verifikasi Aduan",
        eyebrow: "Verifikasi Pengaduan",
        heading: isAccepted ? "Pengaduan Anda Diterima" : "Pengaduan Anda Ditolak",
        bodyHtml: `
            ${greeting(reporterName)}
            ${p(`Permohonan pengaduan yang Anda ajukan telah selesai diverifikasi oleh tim BPSK Provinsi Banten dengan hasil: ${isAccepted ? statusText("DITERIMA", "success") : statusText("DITOLAK", "danger")}.`)}
            ${isAccepted
                ? `
                    ${callout({ tone: "success", label: "Nomor Register Perkara Anda", value: caseNumber || "-", mono: true })}
                    ${p("Simpan nomor register di atas untuk memantau perkembangan penanganan pengaduan Anda di aplikasi.")}
                    ${attachments.length > 0 ? p("Salinan Berkas Pengaduan Anda dalam format PDF kami lampirkan pada email ini.") : ""}
                    ${openAppButton("/dashboard", "Pantau Pengaduan")}
                `
                : `
                    ${callout({ tone: "danger", label: "Alasan Penolakan", value: rejectedReason || "Dokumen belum memenuhi persyaratan." })}
                    ${p("Anda dapat memperbaiki dokumen lalu mengajukan kembali pengaduan melalui aplikasi.")}
                    ${openAppButton("/dashboard", "Buka Aplikasi")}
                `}
        `,
    });

    const textContent = `
        Hasil Verifikasi Aduan - BPSK Banten
        Halo ${reporterName || "Pelapor"},
        Permohonan aduan Anda telah selesai diverifikasi dengan status: ${isAccepted ? 'DITERIMA (APPROVED)' : 'DITOLAK (REJECTED)'}.
        ${isAccepted ? `Nomor Register Perkara: ${caseNumber || '-'}` : `Alasan Penolakan: ${rejectedReason || 'Dokumen belum memenuhi persyaratan.'}`}
        Email ini dikirim secara otomatis oleh sistem BPSK Provinsi Banten.
    `.trim();

    return sendMail({
        to: email,
        subject: `Hasil Verifikasi Aduan - ${isAccepted ? 'Diterima' : 'Ditolak'}`,
        html: htmlContent,
        text: textContent,
        attachments,
    });
};

// Pemberitahuan ke terlapor (hanya kalau Approved)
export const ReportedVerificationResult = async (email, { companyName, ownerName, companyAddress, reporterName, caseNumber, attachments = [] }) => {
    const htmlContent = renderEmail({
        title: "Pemberitahuan Aduan Konsumen - BPSK Banten",
        eyebrow: "Pemberitahuan Resmi",
        heading: "Registrasi Perkara Aduan Konsumen",
        bodyHtml: `
            ${addressee({ ownerName, companyName })}
            ${p(`Melalui surat elektronik ini kami beritahukan bahwa BPSK Provinsi Banten telah menerima dan memverifikasi berkas Permohonan Penyelesaian Sengketa Konsumen yang ditujukan kepada ${strong(companyName || "instansi/perusahaan Anda")}, dengan rincian:`)}
            ${infoTable([
                ["Perusahaan / Usaha", companyName],
                companyAddress ? ["Alamat Usaha", companyAddress] : null,
                ownerName ? ["Pimpinan / Pengurus", ownerName] : null,
                ["Konsumen (Pelapor)", reporterName],
                ["Nomor Register Perkara", caseNumber, { mono: true }],
                ["Status Berkas", "Terverifikasi & Terdaftar"],
            ])}
            ${p("Mohon mempersiapkan dokumen pendukung terkait transaksi atau layanan dengan konsumen yang bersangkutan.", { last: true })}
        `,
    });

    const textContent = `
        Pemberitahuan Registrasi Perkara Aduan Konsumen - BPSK Banten
        Kepada Yth. ${ownerName ? `Bapak/Ibu ${ownerName}` : 'Pimpinan / Pengurus'} (${companyName || 'Pihak Terlapor'}),

        BPSK Provinsi Banten telah menerima dan memverifikasi berkas aduan konsumen dengan rincian:
        - Perusahaan/Usaha: ${companyName || "-"}
        ${companyAddress ? `- Alamat Usaha: ${companyAddress}` : ''}
        ${ownerName ? `- Pimpinan/Pengurus: ${ownerName}` : ''}
        - Nama Konsumen (Pelapor): ${reporterName || "-"}
        - Nomor Register Perkara: ${caseNumber || "-"}
        - Status: Terverifikasi & Terdaftar

        Email ini dikirim secara otomatis oleh Sistem Informasi BPSK Provinsi Banten.
    `.trim();

    return sendMail({
        to: email,
        subject: `[BPSK Banten] Pemberitahuan Aduan Konsumen Masuk - Reg: ${caseNumber || '-'}`,
        html: htmlContent,
        text: textContent,
        attachments,
    });
};

// Penanganan selesai ke pelapor, beserta hasilnya
export const caseCompleted = async (email, { reporterName, caseNumber, lossAmount, decision, settlementMethod, courtResult, attachments = [] }) => {
    const formattedLoss = formatRupiah(lossAmount);

    const htmlContent = renderEmail({
        title: "Penanganan Pengaduan Selesai",
        eyebrow: "Pengaduan Selesai",
        heading: "Penanganan Pengaduan Telah Selesai",
        bodyHtml: `
            ${greeting(reporterName)}
            ${p(`Penanganan perkara pengaduan konsumen yang Anda ajukan telah ${statusText("SELESAI", "success")} ditangani oleh BPSK Provinsi Banten, dengan rincian berikut:`)}
            ${infoTable(completionRows({ caseNumber, decision, settlementMethod, courtResult, lossAmount }))}
            ${p("Terima kasih telah menggunakan layanan BPSK Provinsi Banten untuk penyelesaian sengketa konsumen Anda.")}
            ${attachments.length > 0 ? note("Salinan berkas putusan persidangan kami lampirkan pada email ini.") : ""}
        `,
    });

    const textContent = `
        Penanganan Pengaduan Telah Selesai - BPSK Banten
        Halo ${reporterName || "Pelapor"},
        Penanganan perkara Anda telah SELESAI dengan rincian:
        - Nomor Register Perkara: ${caseNumber || "-"}
        ${decision ? `- Hasil Putusan: ${DECISION_LABELS[decision] || decision}` : ""}
        ${settlementMethod ? `- Metode Penyelesaian: ${settlementMethod}` : ""}
        ${courtResult ? `- Hasil Sidang / Putusan: ${courtResult}` : ""}
        - Jumlah Kerugian Tercatat: ${formattedLoss}
        Terima kasih telah menggunakan layanan BPSK Provinsi Banten.
    `.trim();

    return sendMail({
        to: email,
        subject: `Penanganan Pengaduan Selesai - Reg: ${caseNumber || "-"}`,
        html: htmlContent,
        text: textContent,
        attachments,
    });
};

// Penanganan selesai ke terlapor
export const reportedCaseCompleted = async (email, { companyName, ownerName, reporterName, caseNumber, lossAmount, decision, settlementMethod, courtResult, attachments = [] }) => {
    const formattedLoss = formatRupiah(lossAmount);

    const htmlContent = renderEmail({
        title: "Penanganan Pengaduan Selesai",
        eyebrow: "Pemberitahuan Resmi",
        heading: "Penanganan Pengaduan Telah Selesai",
        bodyHtml: `
            ${addressee({ ownerName, companyName })}
            ${p(`Penanganan perkara pengaduan konsumen atas nama ${strong(reporterName || "Konsumen")} yang melibatkan ${strong(companyName || "instansi/perusahaan Anda")} telah ${statusText("SELESAI", "success")} ditangani oleh BPSK Provinsi Banten, dengan rincian berikut:`)}
            ${infoTable(completionRows({ caseNumber, decision, settlementMethod, courtResult, lossAmount }))}
            ${p("Terima kasih atas kerja sama Anda dalam proses penyelesaian sengketa konsumen ini.")}
            ${attachments.length > 0 ? note("Salinan berkas putusan persidangan kami lampirkan pada email ini.") : ""}
        `,
    });

    const textContent = `
        Penanganan Pengaduan Telah Selesai - BPSK Banten
        Kepada Yth. ${ownerName ? `Bapak/Ibu ${ownerName}` : "Pimpinan / Pengurus"} (${companyName || "Pihak Terlapor"}),
        Penanganan perkara atas nama ${reporterName || "Konsumen"} telah SELESAI dengan rincian:
        - Nomor Register Perkara: ${caseNumber || "-"}
        ${decision ? `- Hasil Putusan: ${DECISION_LABELS[decision] || decision}` : ""}
        ${settlementMethod ? `- Metode Penyelesaian: ${settlementMethod}` : ""}
        ${courtResult ? `- Hasil Sidang / Putusan: ${courtResult}` : ""}
        - Jumlah Kerugian Tercatat: ${formattedLoss}
        Terima kasih atas kerja sama Anda.
    `.trim();

    return sendMail({
        to: email,
        subject: `Penanganan Pengaduan Selesai - Reg: ${caseNumber || "-"}`,
        html: htmlContent,
        text: textContent,
        attachments,
    });
};

// Pencabutan ke pelapor
export const caseWithdrawn = async (email, { reporterName, caseNumber }) => {
    const htmlContent = renderEmail({
        title: "Pengaduan Dicabut",
        eyebrow: "Pencabutan Pengaduan",
        heading: "Pengaduan Anda Dicabut",
        bodyHtml: `
            ${greeting(reporterName)}
            ${p(`Penanganan perkara pengaduan konsumen yang Anda ajukan${caseNumber ? ` dengan Nomor Register ${strong(caseNumber)}` : ""} telah ${statusText("DICABUT", "danger")} sesuai permintaan Anda sebagai pelapor.`)}
            ${callout({ tone: "neutral", html: "Merasa ini sebuah kekeliruan atau ingin bertanya lebih lanjut? Silakan hubungi kantor BPSK Provinsi Banten." })}
        `,
    });

    const textContent = `
        Pemberitahuan Pencabutan Pengaduan - BPSK Banten
        Halo ${reporterName || "Pelapor"},
        Penanganan perkara Anda${caseNumber ? ` dengan Nomor Register ${caseNumber}` : ""} telah DICABUT sesuai permintaan Anda sebagai pelapor.
        Jika Anda merasa ini adalah kekeliruan, silakan hubungi kantor BPSK Provinsi Banten terkait.
        Email ini dikirim secara otomatis oleh sistem BPSK Provinsi Banten.
    `.trim();

    return sendMail({
        to: email,
        subject: `Pemberitahuan: Pengaduan Dicabut${caseNumber ? ` - Reg: ${caseNumber}` : ""}`,
        html: htmlContent,
        text: textContent,
    });
};

// Pencabutan ke admin
export const AdminCaseWithdrawn = async (adminEmail, reporterName, caseNumber, workAreaName) => {
    const htmlContent = renderEmail({
        title: "Pengaduan Dicabut",
        eyebrow: "Pencabutan Pengaduan",
        heading: "Sebuah Pengaduan Dicabut",
        admin: true,
        bodyHtml: `
            ${p("Halo Admin,")}
            ${p("Pengaduan berikut telah dicabut:")}
            ${infoTable([
                ["Wilayah", workAreaName],
                ["Nama Pelapor", reporterName],
                caseNumber ? ["Nomor Register", caseNumber, { mono: true }] : null,
            ])}
        `,
    });

    const textContent = `
        Notifikasi Pencabutan Pengaduan - BPSK Banten
        Halo Admin,
        Pengaduan berikut telah dicabut:
        - Wilayah: ${workAreaName || "-"}
        - Nama Pelapor: ${reporterName || "-"}
        ${caseNumber ? `- Nomor Register: ${caseNumber}` : ""}
    `.trim();

    return sendMail({
        to: adminEmail,
        subject: `Pemberitahuan Admin: Pengaduan Dicabut [${workAreaName || 'BPSK Banten'}]`,
        html: htmlContent,
        text: textContent,
    });
};

// Pencabutan ke terlapor
export const ReportedCaseWithdrawn = async (email, { companyName, ownerName, reporterName, caseNumber }) => {
    const htmlContent = renderEmail({
        title: "Pemberitahuan Pencabutan Perkara",
        eyebrow: "Pemberitahuan Resmi",
        heading: "Pemberitahuan Pencabutan Perkara",
        bodyHtml: `
            ${addressee({ ownerName, companyName })}
            ${p(`Perkara pengaduan konsumen atas nama ${strong(reporterName || "-")}${caseNumber ? ` dengan Nomor Register ${strong(caseNumber)}` : ""} yang ditujukan kepada ${esc(companyName || "instansi/perusahaan Anda")} telah ${statusText("DICABUT", "danger")} oleh pelapor, sehingga tidak perlu ditindaklanjuti lebih jauh.`, { last: true })}
        `,
    });

    const textContent = `
        Pemberitahuan Pencabutan Perkara - BPSK Banten
        Kepada Yth. ${ownerName ? `Bapak/Ibu ${ownerName}` : 'Pimpinan / Pengurus'} (${companyName || 'Pihak Terlapor'}),

        Perkara pengaduan konsumen atas nama ${reporterName || "-"}${caseNumber ? ` dengan Nomor Register ${caseNumber}` : ""} telah DICABUT oleh pelapor, sehingga tidak perlu ditindaklanjuti lebih jauh.

        Email ini dikirim secara otomatis oleh Sistem Informasi BPSK Provinsi Banten.
    `.trim();

    return sendMail({
        to: email,
        subject: `[BPSK Banten] Pemberitahuan Pencabutan Perkara${caseNumber ? ` - Reg: ${caseNumber}` : ""}`,
        html: htmlContent,
        text: textContent,
    });
};
