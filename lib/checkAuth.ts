import supabase from './supabaseClient';

export async function checkAuthAndRole() {
  // Cek auth user
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  console.log('=== AUTH CHECK ===');
  console.log('Auth User:', user);
  console.log('Auth Error:', authError);

  if (!user) {
    console.error('User not authenticated!');
    return;
  }

  // Cek data di tabel users
  const { data: userData, error: userError } = await supabase
    .from('users')
    .select('*')
    .eq('id', user.id)
    .single();

  console.log('User Data from table:', userData);
  console.log('User Error:', userError);
  console.log('User Role:', userData?.role);
  console.log('==================');
}