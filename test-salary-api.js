// Direct API test for salary creation

async function testSalaryCreation() {
  console.log('Testing Salary API...\n');

  // First, get employees list to get a valid employeeId
  console.log('1. Getting employees list...');
  const testUser = JSON.stringify({
    id: 'test-user-id',
    role: 'ADMIN',
    employeeId: null
  });

  const employeesResponse = await fetch('http://localhost:3000/api/employees', {
    headers: {
      'x-test-user': testUser
    }
  });

  if (!employeesResponse.ok) {
    console.log('❌ Failed to get employees:', await employeesResponse.text());
    return;
  }

  const employeesData = await employeesResponse.json();
  console.log(`✓ Got ${employeesData.data.length} employees`);

  if (employeesData.data.length === 0) {
    console.log('❌ No employees found in database');
    return;
  }

  const employee = employeesData.data[0];
  console.log(`   Using employee: ${employee.name} (${employee.id})\n`);

  // Now try to create a salary
  console.log('2. Creating salary...');
  const salaryData = {
    employeeId: employee.id,
    yearMonth: '2024-12',
    baseSalary: 5000000,
    mealAllowance: 200000,
    transportAllowance: 150000,
    tax: 500000,
    netSalary: 4850000
  };

  console.log('   Payload:', JSON.stringify(salaryData, null, 2));

  const salaryResponse = await fetch('http://localhost:3000/api/salaries', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-test-user': testUser
    },
    body: JSON.stringify(salaryData)
  });

  console.log(`   Response status: ${salaryResponse.status}`);

  const salaryResult = await salaryResponse.json();
  console.log('   Response:', JSON.stringify(salaryResult, null, 2));

  if (salaryResponse.ok) {
    console.log('\n✅ Salary created successfully!');
  } else {
    console.log('\n❌ Salary creation failed!');
  }
}

testSalaryCreation().catch(console.error);
