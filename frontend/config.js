// Ganti dengan URL Web App Apps Script (berakhiran /exec)
const API_URL = 'https://script.google.com/macros/s/AKfycbwadIsSvWRvr3b4y7FftAsyNERsBkARQIdDFd2sbAEmYcyUsAYm-OjlaPpdJIQj-PPX/exec';

// Format field: [nama_kolom, label, tipe atau daftar pilihan, wajib]
const ENTITIES = {
  instansi: {
    label: 'Instansi', key: 'Tahun_Anggaran', roles: ['super_admin', 'pptk', 'bendahara', 'petugas'],
    cols: ['Tahun_Anggaran', 'Nama_Puskesmas', 'Nomor_DPA', 'Nama_KPA'],
    fields: [['Tahun_Anggaran', 'Tahun anggaran', 'text', 1], ['Nama_Puskesmas', 'Nama puskesmas', 'text', 1],
      ['Alamat_Puskesmas', 'Alamat'], ['Nomor_DPA', 'Nomor DPA'], ['Tanggal_DPA', 'Tanggal DPA', 'date'],
      ['Nama_KPA', 'Nama KPA'], ['NIP_KPA', 'NIP KPA'], ['Nama_PPTK', 'Nama PPTK'], ['NIP_PPTK', 'NIP PPTK'],
      ['Nama_Bendahara', 'Nama Bendahara'], ['NIP_Bendahara', 'NIP Bendahara'],
      ['Nama_Verifikatur', 'Nama Verifikatur'], ['NIP_Verifikatur', 'NIP Verifikatur']]
  },
  users: {
    label: 'Pengguna', key: 'User_ID', roles: ['super_admin'],
    cols: ['Username', 'Nama_Lengkap', 'Role', 'Status_Aktif'],
    fields: [['Username', 'Username', 'text', 1], ['Nama_Lengkap', 'Nama lengkap', 'text', 1],
      ['Role', 'Role', ['petugas', 'pptk', 'bendahara', 'super_admin'], 1],
      ['Status_Aktif', 'Status', ['Aktif', 'Nonaktif'], 1],
      ['Password', 'Password (min. 8; kosongkan jika tidak diubah)', 'password']]
  },
  sdm: {
    label: 'SDM', key: 'SDM_ID', roles: ['super_admin', 'pptk', 'bendahara', 'petugas'],
    cols: ['Nama', 'Kategori', 'Jabatan_Desa', 'Nama_Bank', 'No_Rekening'],
    fields: [['Nama', 'Nama', 'text', 1], ['Kategori', 'Kategori', ['ASN', 'Non ASN', 'Kader'], 1],
      ['NIP_NRTKK', 'NIP / NRTKK'], ['Jabatan_Desa', 'Jabatan / desa'], ['Nama_Bank', 'Nama bank'],
      ['No_Rekening', 'Nomor rekening'], ['NPWP', 'NPWP']]
  },
  penyedia: {
    label: 'Penyedia', key: 'Penyedia_ID', roles: ['super_admin', 'pptk', 'bendahara'],
    cols: ['Nama_Perusahaan', 'Nama_Pemilik', 'Nama_Bank', 'No_Rekening'],
    fields: [['Nama_Perusahaan', 'Nama perusahaan', 'text', 1], ['Nama_Pemilik', 'Nama pemilik'],
      ['NIK_Pemilik', 'NIK pemilik'], ['NPWP_Perusahaan', 'NPWP'], ['Alamat_Perusahaan', 'Alamat'],
      ['Nama_Bank', 'Nama bank'], ['No_Rekening', 'Nomor rekening']]
  }
};
