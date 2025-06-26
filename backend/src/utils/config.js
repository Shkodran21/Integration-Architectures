const config = {
    orangeHRM: {
        baseUrl: 'https://sepp-hrm.inf.h-brs.de/symfony/web/index.php/api/v1',
        authUrl: 'https://sepp-hrm.inf.h-brs.de/symfony/web/index.php/oauth/issueToken',
        clientId: 'api_oauth_id',
        clientSecret: 'oauth_secret',
        username: 'to123',
        password: '*Safb02da42Demo$',
        endpoints: {
            employees: '/employee/search',
            bonus: '/employee/{id}/bonussalary'
        }
    },
    openCRX: {
        baseUrl: 'https://sepp-crm.inf.h-brs.de/opencrx-rest-CRX/',
        auth: {
            username: 'guest',
            password: 'guest'
        },
        endpoints: {
            accounts: '/org.opencrx.kernel.account1/provider/CRX/segment/Standard/account',
            salesOrders: '/org.opencrx.kernel.contract1/provider/CRX/segment/Standard/salesOrder',
            position: '/org.opencrx.kernel.contract1/provider/CRX/segment/Standard/salesOrder/{id}/position',
            product:'/org.opencrx.kernel.product1/provider/CRX/segment/Standard/product/{id}'
        }
    }

};


module.exports = config;
