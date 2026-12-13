using System;
using System.Drawing;
using System.Drawing.Imaging;
using System.IO;
using System.Reflection;

class RenderWikiMaps
{
    static int Main(string[] args)
    {
        Assembly assembly = Assembly.LoadFrom(args[0]);
        Type assetsType = assembly.GetType("NexiaPngToMap.EditorAssets", true);
        Type mapType = assembly.GetType("NexiaPngToMap.MapData", true);
        object assets = Activator.CreateInstance(assetsType, new object[] { args[1], true });
        MethodInfo read = mapType.GetMethod("Read");
        MethodInfo draw = assetsType.GetMethod("Draw");
        MethodInfo unknown = assetsType.GetMethod("Unknown");
        int rendered = 0, failed = 0;
        using (StreamWriter report = new StreamWriter(args[3], false))
        {
            foreach (string line in File.ReadAllLines(args[2]))
            {
                string[] row = line.Split('\t');
                string id = row[0], input = row[1], output = row[2];
                try
                {
                    object map = read.Invoke(null, new object[] { input });
                    int missing = (int)unknown.Invoke(assets, new object[] { map });
                    if (missing != 0)
                    {
                        throw new InvalidDataException("Tile/object tidak tersedia: " + missing);
                    }
                    int width = (int)mapType.GetField("Width").GetValue(map);
                    int height = (int)mapType.GetField("Height").GetValue(map);
                    if (!File.Exists(output) || (row.Length > 3 && row[3] == "1"))
                    {
                        using (Bitmap image = new Bitmap(width * 24, height * 24))
                        {
                            using (Graphics graphics = Graphics.FromImage(image))
                            {
                                graphics.Clear(Color.Black);
                                draw.Invoke(assets, new object[] { graphics, map, new Rectangle(0, 0, width, height), 24, Point.Empty, true, true });
                            }
                            image.Save(output, ImageFormat.Png);
                        }
                    }
                    report.WriteLine(id + "\tok\t" + width + "\t" + height);
                    rendered++;
                }
                catch (Exception exception)
                {
                    Exception cause = exception.InnerException ?? exception;
                    report.WriteLine(id + "\terror\t" + cause.Message.Replace('\t', ' ').Replace('\n', ' '));
                    failed++;
                }
                report.Flush();
                if ((rendered + failed) % 50 == 0)
                {
                    Console.WriteLine("Map selesai: " + rendered + "; belum dapat dirender: " + failed);
                }
            }
        }
        ((IDisposable)assets).Dispose();
        Console.WriteLine("Selesai: " + rendered + "; gagal: " + failed);
        return failed == 0 ? 0 : 1;
    }
}
