import assert from 'node:assert/strict'
import { test } from 'node:test'
import request from 'supertest'
import { app } from '../src/app.js'
import { isDbConnected } from '../src/config/db.js'
import { connectDb } from '../src/config/db.js'
import { User } from '../src/models/User.js'

const email = `auth-${Date.now()}@example.com`

test('signup, login, and me work with a real account', async (t) => {
  if (!process.env.MONGODB_URI) {
    t.skip('MongoDB is required for auth tests')
    return
  }
  try {
    await connectDb()
  } catch {
    t.skip('MongoDB is required for auth tests')
    return
  }
  if (!isDbConnected()) {
    t.skip('MongoDB is required for auth tests')
    return
  }

  try {
    const created = await request(app)
      .post('/api/auth/signup')
      .send({ name: 'Test User', email, password: 'password12' })
      .expect(201)

    assert.equal(created.body.success, true)
    assert.equal(created.body.user.email, email)
    assert.equal(created.body.user.remainingGenerations, 1)
    assert.equal(typeof created.body.token, 'string')
    assert.equal('passwordHash' in created.body.user, false)

    const me = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${created.body.token}`)
      .expect(200)
    assert.equal(me.body.user.email, email)

    const login = await request(app)
      .post('/api/auth/login')
      .send({ email, password: 'password12' })
      .expect(200)
    assert.equal(typeof login.body.token, 'string')

    await request(app).post('/api/auth/login').send({ email, password: 'wrong-pass' }).expect(401)
  } finally {
    await User.deleteOne({ email })
  }
})
