/**
 * Test dark mode implementation
 */

async function testDarkMode() {
  console.log('Testing dark mode implementation...\n');

  try {
    const response = await fetch('http://localhost:8085/', { method: 'GET' });

    if (response.ok) {
      const html = await response.text();

      console.log('✅ Frontend is responding');

      // Check if dark mode classes are in HTML
      if (html.includes('dark:')) {
        console.log('✅ Dark mode Tailwind classes detected in build');
      } else {
        console.log('❌ No dark: classes found - Tailwind might not have processed them');
      }

      // Check for ThemeProvider
      if (html.includes('ThemeProvider') || html.includes('ThemeContext')) {
        console.log('✅ Theme system files likely compiled');
      }

      console.log('\n📋 Manual verification needed:');
      console.log('1. Open http://localhost:8085 in browser');
      console.log('2. Look for theme toggle button in header (sun/moon icon)');
      console.log('3. Click toggle - page should switch between light/dark modes');
      console.log('4. Check localStorage for "caleo-theme" key');
      console.log('5. Verify no white flash on load');
      console.log('6. Test all pages in both modes');

    } else {
      console.log('❌ Frontend returned:', response.status);
    }
  } catch (error) {
    console.log('❌ Error:', error.message);
  }
}

testDarkMode();
