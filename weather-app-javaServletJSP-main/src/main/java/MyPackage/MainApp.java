package MyPackage;

import java.io.File;
import org.apache.catalina.startup.Tomcat;

public class MainApp {
    public static void main(String[] args) throws Exception {
        Tomcat tomcat = new Tomcat();
        tomcat.setPort(8080);
        tomcat.getConnector();

        String docBase = new File("src/main/webapp").getAbsolutePath();
        tomcat.addWebapp("", docBase);

        System.out.println("--------------------------------------------------");
        System.out.println("  Weather App running at: http://localhost:8080/  ");
        System.out.println("--------------------------------------------------");

        tomcat.start();
        tomcat.getServer().await();
    }
}
