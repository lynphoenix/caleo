// Use native fetch (available in Node 18+)
async function createTestSessionWithCode() {
  const baseUrl = 'http://localhost:3001';

  try {
    // 1. Register a test device
    console.log('1. Registering test device...');
    const deviceRes = await fetch(`${baseUrl}/api/devices/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        authToken: 'test-code-blocks-token',
        hostname: 'Test-Code-Machine',
        platform: 'macos',
        type: 'desktop',
      }),
    });
    const deviceData = await deviceRes.json();
    console.log('✓ Device registered:', deviceData.device.id);

    // 2. Create a session
    console.log('\n2. Creating test session...');
    const sessionRes = await fetch(`${baseUrl}/api/sessions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${deviceData.device.authToken}`,
      },
      body: JSON.stringify({
        deviceId: deviceData.device.id,
        title: 'Code Block Test Session',
        workingDirectory: '/test/code-blocks',
      }),
    });
    const sessionData = await sessionRes.json();
    console.log('✓ Session created:', sessionData.session.id);

    // 3. Add messages with code blocks
    console.log('\n3. Adding messages with code blocks...');

    // Message 1: JavaScript code
    await fetch(`${baseUrl}/api/sessions/${sessionData.session.id}/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${deviceData.device.authToken}`,
      },
      body: JSON.stringify({
        role: 'user',
        content: 'Can you show me a JavaScript example?',
        timestamp: new Date().toISOString(),
      }),
    });

    await fetch(`${baseUrl}/api/sessions/${sessionData.session.id}/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${deviceData.device.authToken}`,
      },
      body: JSON.stringify({
        role: 'assistant',
        content: `Here's a JavaScript example:\n\n\`\`\`javascript\nfunction calculateSum(a, b) {\n  // Add two numbers\n  const result = a + b;\n  return result;\n}\n\nconst total = calculateSum(5, 10);\nconsole.log('Total:', total);\n\`\`\`\n\nThis function takes two parameters and returns their sum.`,
        timestamp: new Date(Date.now() + 1000).toISOString(),
      }),
    });

    // Message 2: Python code
    await fetch(`${baseUrl}/api/sessions/${sessionData.session.id}/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${deviceData.device.authToken}`,
      },
      body: JSON.stringify({
        role: 'user',
        content: 'How about Python?',
        timestamp: new Date(Date.now() + 2000).toISOString(),
      }),
    });

    await fetch(`${baseUrl}/api/sessions/${sessionData.session.id}/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${deviceData.device.authToken}`,
      },
      body: JSON.stringify({
        role: 'assistant',
        content: `Here's a Python example:\n\n\`\`\`python\nclass Calculator:\n    def __init__(self):\n        self.result = 0\n    \n    def add(self, x, y):\n        \"\"\"Add two numbers\"\"\"\n        self.result = x + y\n        return self.result\n\ncalc = Calculator()\nprint(f"Result: {calc.add(15, 25)}")\n\`\`\`\n\nThis Python class demonstrates object-oriented programming.`,
        timestamp: new Date(Date.now() + 3000).toISOString(),
      }),
    });

    // Message 3: TypeScript code
    await fetch(`${baseUrl}/api/sessions/${sessionData.session.id}/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${deviceData.device.authToken}`,
      },
      body: JSON.stringify({
        role: 'assistant',
        content: `And here's TypeScript:\n\n\`\`\`typescript\ninterface User {\n  id: number;\n  name: string;\n  email: string;\n}\n\nfunction greetUser(user: User): string {\n  return \`Hello, \${user.name}!\`;\n}\n\nconst user: User = {\n  id: 1,\n  name: 'Alice',\n  email: 'alice@example.com'\n};\n\nconsole.log(greetUser(user));\n\`\`\`\n\nTypeScript adds static typing to JavaScript.`,
        timestamp: new Date(Date.now() + 4000).toISOString(),
      }),
    });

    console.log('✓ Messages added successfully');
    console.log(`\n✅ Test session created! Session ID: ${sessionData.session.id}`);
    console.log(`Visit: http://localhost:8085/sessions/${sessionData.session.id}`);

    return sessionData.session.id;
  } catch (error) {
    console.error('Error:', error);
    throw error;
  }
}

createTestSessionWithCode();
