describe('Login Page', () => {
  // Creates the account when it does not exist yet, so this file can run on its own
  before(() => {
    cy.request({
      method: 'POST',
      url: '/api/auth/signup',
      body: { name: 'Test User', email: 'test@gmail.com', password: 'password123' },
      failOnStatusCode: false,
    })
  })

  beforeEach(() => {
    cy.visit('/login')
  })

  it('should display login form', () => {
    cy.get('input[type="email"]').should('be.visible')
    cy.get('input[type="password"]').should('be.visible')
    cy.get('button[type="submit"]').should('be.visible')
  })

  it('should login with valid credentials', () => {
    cy.get('input[type="email"]').type('test@gmail.com')
    cy.get('input[type="password"]').type('password123')
    cy.get('button[type="submit"]').click()
    cy.url().should('include', '/main')
  })

  it('should log in again on another device without logging out first', () => {
    for (let i = 0; i < 2; i++) {
      cy.clearLocalStorage()
      cy.visit('/login')
      cy.get('input[type="email"]').type('test@gmail.com')
      cy.get('input[type="password"]').type('password123')
      cy.get('button[type="submit"]').click()
      cy.url().should('include', '/main')
    }
  })

  it('should send visitors who are not logged in to the login page', () => {
    cy.visit('/main')
    cy.url().should('include', '/login')
  })

  it('should show error with invalid credentials', () => {
    cy.get('input[type="email"]').type('wrong@gmail.com')
    cy.get('input[type="password"]').type('wrongpassword')
    cy.get('button[type="submit"]').click()
    cy.contains('Invalid email or password.').should('be.visible')
    cy.url().should('include', '/login')
  })
})
