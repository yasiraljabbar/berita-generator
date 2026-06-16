import fs from 'fs';

const files = [
  'src/components/AlertModal.tsx',
  'src/components/BottomNav.tsx',
  'src/components/ConfirmModal.tsx',
  'src/components/CreateNews.tsx',
  'src/components/Dashboard.tsx',
  'src/components/HistoryList.tsx',
  'src/components/Home.tsx',
  'src/components/InstallPrompt.tsx',
  'src/components/NewsList.tsx',
  'src/components/Profile.tsx',
  'src/App.tsx',
  'src/main.tsx',
  'src/lib/firebase.ts'
];

const header = '// Author: Habib Ismail Al Qadri\n';

for (const file of files) {
  try {
    const content = fs.readFileSync(file, 'utf8');
    if (!content.includes('Author: Habib Ismail Al Qadri')) {
      fs.writeFileSync(file, header + content);
      console.log('Added to', file);
    }
  } catch (err) {
    console.error('Failed processing', file, err);
  }
}
