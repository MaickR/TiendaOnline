const fetch = require('node-fetch');

const API_URL = 'http://localhost:3000/api';
let token = '';
let usuarioId = 0;

async function probarAPI() {
  console.log('🚀 Iniciando pruebas de API Super Tienda...');
  console.log('-------------------------------------------');

  try {
    // 1. Prueba de Registro
    console.log('1️⃣  Probando Registro...');
    const usuarioPrueba = {
      nombre: 'Usuario Test',
      correo: `test${Date.now()}@ejemplo.com`,
      contrasena: '123456',
      telefono: '5551234567',
      direccion: 'Calle Prueba 123'
    };

    const resRegistro = await fetch(`${API_URL}/autenticacion/registro`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(usuarioPrueba)
    });

    const dataRegistro = await resRegistro.json();
    if (resRegistro.ok) {
      console.log('✅ Registro exitoso:', dataRegistro.mensaje);
      token = dataRegistro.token;
      usuarioId = dataRegistro.datos.id;
    } else {
      console.error('❌ Error en registro:', dataRegistro);
      return;
    }

    // 2. Prueba de Login
    console.log('\n2️⃣  Probando Login...');
    const resLogin = await fetch(`${API_URL}/autenticacion/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        correo: usuarioPrueba.correo,
        contrasena: usuarioPrueba.contrasena
      })
    });

    const dataLogin = await resLogin.json();
    if (resLogin.ok) {
      console.log('✅ Login exitoso:', dataLogin.mensaje);
      token = dataLogin.token; // Actualizar token por si acaso
    } else {
      console.error('❌ Error en login:', dataLogin);
      return;
    }

    // 3. Prueba de Perfil (Ruta protegida)
    console.log('\n3️⃣  Probando Obtener Perfil (Protegido)...');
    const resPerfil = await fetch(`${API_URL}/autenticacion/perfil`, {
      method: 'GET',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      }
    });

    const dataPerfil = await resPerfil.json();
    if (resPerfil.ok) {
      console.log('✅ Perfil obtenido:', dataPerfil.datos.nombre);
    } else {
      console.error('❌ Error obteniendo perfil:', dataPerfil);
    }

    // 4. Prueba de Productos
    console.log('\n4️⃣  Probando Listar Productos...');
    const resProductos = await fetch(`${API_URL}/productos`);
    const dataProductos = await resProductos.json();
    
    if (resProductos.ok) {
      console.log(`✅ Productos obtenidos: ${dataProductos.datos.length} productos encontrados`);
      if (dataProductos.datos.length > 0) {
        console.log(`   Ejemplo: ${dataProductos.datos[0].nombre} - $${dataProductos.datos[0].precio}`);
      }
    } else {
      console.error('❌ Error obteniendo productos:', dataProductos);
    }

    // 5. Prueba de Crear Orden
    console.log('\n5️⃣  Probando Crear Orden...');
    // Necesitamos un producto real
    if (dataProductos.datos.length > 0) {
      const producto = dataProductos.datos[0];
      const orden = {
        items: [
          { productoId: producto.id, cantidad: 1 }
        ],
        metodoPago: 'efectivo',
        direccionEnvio: 'Calle Prueba 123',
        notas: 'Prueba automatizada'
      };

      const resOrden = await fetch(`${API_URL}/ordenes`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(orden)
      });

      const dataOrden = await resOrden.json();
      if (resOrden.ok) {
        console.log('✅ Orden creada exitosamente:', dataOrden.mensaje);
        console.log(`   ID Orden: ${dataOrden.datos.ordenId}, Total: $${dataOrden.datos.total}`);
      } else {
        console.error('❌ Error creando orden:', dataOrden);
      }
    } else {
      console.log('⚠️ No hay productos para probar la creación de órdenes');
    }

    console.log('\n-------------------------------------------');
    console.log('🎉 ¡Todas las pruebas finalizadas!');

  } catch (error) {
    console.error('❌ Error fatal en las pruebas:', error);
  }
}

probarAPI();
