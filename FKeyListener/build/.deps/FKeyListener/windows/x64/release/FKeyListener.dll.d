{
    files = {
        [[build\.objs\FKeyListener\windows\x64\release\src\FKeyHook.cpp.obj]],
        [[build\.objs\FKeyListener\windows\x64\release\src\main.cpp.obj]]
    },
    values = {
        [[D:\Program Files\Microsoft Visual Studio\2022\VC\Tools\MSVC\14.50.35717\bin\HostX64\x64\link.exe]],
        {
            "-nologo",
            "-machine:x64",
            [[-libpath:C:\Users\lvyg\AppData\Local\.xmake\packages\l\levilamina\1.9.5\c57883566cf3486cb5d8749f2ccf13d1\lib]],
            [[-libpath:C:\Users\lvyg\AppData\Local\.xmake\packages\f\fmt\11.2.0\ee1902dd7cff4195a287949f80dbce70\lib]],
            [[-libpath:C:\Users\lvyg\AppData\Local\.xmake\packages\l\leveldb\1.23\2532d000dc9d47cbb618c80ba0e6d806\lib]],
            [[-libpath:C:\Users\lvyg\AppData\Local\.xmake\packages\s\snappy\1.2.2\b3244272357b4994abb43dc0aa939d28\lib]],
            [[-libpath:C:\Users\lvyg\AppData\Local\.xmake\packages\s\symbolprovider\v1.2.0\716edebcb0f14dbbbc97a0d6aa352593\lib]],
            "/opt:ref",
            "/opt:icf",
            "LeviLamina.lib",
            "fmt.lib",
            "leveldb.lib",
            "snappy.lib",
            "SymbolProvider.lib",
            "winmm.lib",
            "gdi32.lib",
            "user32.lib"
        }
    }
}