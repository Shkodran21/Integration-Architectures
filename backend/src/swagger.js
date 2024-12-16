const swaggerAutogen = require('swagger-autogen')();

const doc = {
    info: {
        title: 'Copilot API',
        description: 'API documentation for the Copilot project',
    },
    host: 'https://localhost:8080',
    schemes: ['http'],
    definitions: {
        SalesOrder: {
            id: '123',
            name: 'Sample Sales Order',
            totalAmount: 5500.00,
            customer: {
                name: 'Test Customer',
                governmentId: '123456789',
            },
            salesRep: {
                name: 'John Doe',
                governmentId: '987654321',
            },
        },
        Account: {
            id: 'abc123',
            fullName: 'Jane Doe',
            governmentId: '456789123',
        },
    },
};

const outputFile = './swagger-output.json';
const endpointsFiles = [
    './app.js', // Hauptdatei
    './routes/open-crx-Route',
    './routes/orange-hrm-Route',
    './routes/performance-record-Route',
    './routes/salesman-Route'
];


swaggerAutogen(outputFile, endpointsFiles).then(() => {
    console.log('Swagger file generated!');
});
