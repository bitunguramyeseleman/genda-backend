import 'dotenv/config'

import { randomUUID } from 'node:crypto'
import { createConnection } from 'mysql2/promise'
import { createInterface, emitKeypressEvents } from 'node:readline'
import { createInterface as createPrompt } from 'node:readline/promises'
import { stdin, stdout } from 'node:process'

import { hashPassword } from '../utils/password.js'

// Normal text input
async function getInput(question) {
  const rl = createPrompt({
    input: stdin,
    output: stdout,
  })

  try {
    return (await rl.question(question)).trim()
  } finally {
    rl.close()
  }
}

// Hidden password input
function getHiddenInput(question) {
  return new Promise((resolve, reject) => {
    if (!stdin.isTTY || typeof stdin.setRawMode !== 'function') {
      reject(
        new Error('Fungura Git Bash terminal kugira ngo winjize password mu buryo bwihishe.')
      )
      return
    }

    emitKeypressEvents(stdin)
    stdin.setRawMode(true)
    stdin.resume()

    let value = ''

    stdout.write(question)

    function cleanup() {
      stdin.removeListener('keypress', handleKeypress)
      stdin.setRawMode(false)
      stdout.write('\n')
    }

    function handleKeypress(character, key) {
      if (key?.ctrl && key.name === 'c') {
        cleanup()
        reject(new Error('Igikorwa gihagaritswe.'))
        return
      }

      if (key?.name === 'return' || key?.name === 'enter') {
        cleanup()
        resolve(value)
        return
      }

      if (key?.name === 'backspace') {
        if (value.length > 0) {
          value = value.slice(0, -1)
          stdout.write('\b \b')
        }
        return
      }

      if (character && !key?.ctrl && !key?.meta) {
        value += character
        stdout.write('*')
      }
    }

    stdin.on('keypress', handleKeypress)
  })
}

async function createSuperAdmin() {
  let connection

  try {
    console.log('\n================================')
    console.log('   GENDACOM SUPER ADMIN SETUP')
    console.log('================================\n')

    const fullName = await getInput('Andika amazina ya Super Admin: ')
    const phone = await getInput('Andika telephone: ')
    const emailInput = await getInput('Andika email (ushobora gusiga ari ubusa): ')

    const email = emailInput || null

    if (!fullName || fullName.length < 2) {
      throw new Error('Amazina ntabwo yuzuye.')
    }

    if (!phone || phone.length < 9) {
      throw new Error('Telephone ntabwo yemewe.')
    }

    if (
      email &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
      throw new Error('Email ntabwo yemewe.')
    }

    const password = await getHiddenInput('Shyiramo password: ')
    const confirmPassword = await getHiddenInput('Ongera wandike password: ')

    if (password !== confirmPassword) {
      throw new Error('Password ebyiri ntizihuye.')
    }

    // Generate password hash
    const passwordHash = await hashPassword(password)

    // Connect to database
    connection = await createConnection({
      host: process.env.DB_HOST || '127.0.0.1',
      port: Number(process.env.DB_PORT || 3306),
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'gendacom',
    })

    await connection.beginTransaction()

    // Check Super Admin role
    const [roles] = await connection.execute(
      `SELECT id
       FROM roles
       WHERE name = ?
       LIMIT 1`,
      ['super_admin']
    )

    if (roles.length === 0) {
      throw new Error(
        'Role super_admin ntiyabonetse muri roles table.'
      )
    }

    const roleId = roles[0].id

    // Prevent duplicate Super Admin setup
    const [existingAdmins] = await connection.execute(
      `SELECT u.id
       FROM users u
       JOIN user_roles ur ON ur.user_id = u.id
       JOIN roles r ON r.id = ur.role_id
       WHERE r.name = ?
       LIMIT 1`,
      ['super_admin']
    )

    if (existingAdmins.length > 0) {
      throw new Error(
        'Super Admin asanzwe ari muri database. Nta yindi konti ikenewe.'
      )
    }

    // Create user
    const userId = randomUUID()

    await connection.execute(
      `INSERT INTO users (
        id,
        full_name,
        phone,
        email,
        password_hash,
        status
      ) VALUES (?, ?, ?, ?, ?, ?)`,
      [
        userId,
        fullName,
        phone,
        email,
        passwordHash,
        'active',
      ]
    )

    // Assign Super Admin role
    // assigned_by = NULL because this is the first Super Admin
    await connection.execute(
      `INSERT INTO user_roles (
        user_id,
        role_id,
        assigned_by
      ) VALUES (?, ?, NULL)`,
      [
        userId,
        roleId,
      ]
    )

    await connection.commit()

    console.log('\n================================')
    console.log(' SUPER ADMIN YAKOZWE NEZA!')
    console.log('================================')
    console.log('Name:', fullName)
    console.log('Phone:', phone)
    console.log('Role: super_admin')
    console.log('Status: active')
    console.log('User ID:', userId)
    console.log('================================\n')

  } catch (error) {
    if (connection) {
      await connection.rollback()
    }

    console.error('\nIKOSA:', error.message)

  } finally {
    if (connection) {
      await connection.end()
    }
  }
}

createSuperAdmin()